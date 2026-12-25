window.addEventListener("DOMContentLoaded", loadUserInformation);
const logoutButton = document.getElementById('logout');
let billFormOpen = false;
let billDeletionFormOpen = false;
let accNumList = new Set();
let username = "";
let yearlyIncome = 0;





function calculate() {

}

async function loadUserInformation() {
    try {
        const token = localStorage.getItem('accessToken')
        const user = await fetch("http://localhost:8080/authenticate/you", {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            }
        });
        if(!user.ok || user.status === 401) {
            //throw new Error("Not Authenticated");
            refresh();
            return;
        }

        frontUser = await user.json();
        //console.log(frontUser);
        let totalMoney = 0;
        let totalAccounts = 0;
        Object.entries(frontUser.usersAccounts).forEach(([accNumber, account]) => {
            accNumList.add(accNumber);
            totalMoney += account.currency;
            totalAccounts++;
        })
        await loadUserBillsAndPayments();
        //console.log(totalMoney);
        //console.log(totalAccounts);
        document.getElementById('total-acc-money').innerText = `
        Member: ${frontUser.username} Total Money: $ ${totalMoney} | Number of Accounts: ${totalAccounts} | Yearly Income: ${yearlyIncome}`
        username = frontUser.username;
        //console.log(accNumList)
        
    } catch(ex) {
        console.log(ex);
    }
}

async function refresh() {
    const newToken = await fetch("http://localhost:8080/authenticate/refresh", {
        method: "POST",
        credentials: "include"
    });

    if(!newToken.ok) {
        localStorage.removeItem("accessToken");
        window.location.href = "http://localhost:5500/index.html";
    }

    const tokenData = await newToken.json();
    //console.log(tokenData);

    localStorage.setItem(
        "accessToken",
        tokenData.token
    );

    await loadUserInformation();
}

async function getFinancalInformation() {

}

async function loadUserBillsAndPayments() {
    document.getElementById('user-bills').innerHTML = ``;
    let totalDeductions = 0;
    let totalRevenue = 0;
    let cycles = 0
    accNumList.forEach( async (accNumber) => {
        try {
            const bill = await fetch(`http://localhost:8080/web/bank/billsOrPayments/user=${accNumber}`, {
            method: "GET",
            credentials: "include",
            headers: {
                "content-type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("accessToken")}`
            }})

            if(bill.status === 401) {
                await refresh();
                return loadUserBillsAndPayments()
            }

            if(!bill.ok) {
                console.log("ERROR");
            }
            const formattedBill = await bill.json();
            //console.log(formattedBill)
            formattedBill.forEach( (bill) =>{
                let symbol = "";
                if(bill.type === "DEDUCTION") {
                    symbol = "-";
                } else {
                    symbol = "+"
                }
                if(bill.billOccurrence === "REPEATING") {
                    document.getElementById('user-bills').innerHTML += `
                <h3>${bill.name}</h3>
                <p>Monthly Transaction: ${symbol} $${bill.amount}</p>
                <p>From account ${bill.custAccount}</p>
                <hr>`
                    if(symbol === "-") {
                        totalDeductions += (-Math.abs(bill.amount) * 12);
                    } else {
                        totalRevenue += (Math.abs(bill.amount) * 12);
                    }
                } else {
                    document.getElementById('user-bills').innerHTML += `
                    <h3>${bill.name}</h3>
                    <p>One time Transaction: ${symbol} $${bill.amount}</p>
                    <p>From Account ${bill.custAccount}</p>
                    <hr>`
                    if(symbol === "-") {
                        totalDeductions += -Math.abs(bill.amount);
                    } else {
                        totalRevenue += bill.amount;
                    }
                }
            
            })
            if(cycles === accNumList.size-1) {
                let yearlyRevenue = totalDeductions + totalRevenue;
                document.getElementById('user-bills').innerHTML += `
                <p>Total yearly revenue: ${Math.trunc(yearlyRevenue * 100) / 100}</p>`
                yearlyIncome = Math.trunc(yearlyRevenue * 100) / 100;
            }
        } catch(ex) {
            console.log(ex);
        }
        cycles++;
    })
}

async function openBillForm() {
    if(billDeletionFormOpen) {
        document.getElementById('form-area').innerHTML = ``
        billDeletionFormOpen = false;
        if(billFormOpen === false) {
            const accNumArray = [...accNumList];
            document.getElementById('form-area').innerHTML += `
            <label>Enter bill name: </label><input id="bill-name" type="text"><br>
            <label>Payment or deduction: </label>
            <select id="type-choice">
                <option>Bill</option>
                <option>Payment</option>
            </select><br>
            <label>Choose Date: </label><input id="bill-date" type="date"><br>
            <label>Amount to be paid: <label><input id="bill-amount" type="number" value=0><br>
            <label>Repeating: </label><input id="type-repeating" type="radio"><br>
            <label>Tied Account: </label><select id="account-list"></select><br>
            <label>Enter pin: </label><input id="cust-pin" type="number" value=0000>
            <button id="doc-bill" onclick="documentBill()">Submit</button>`
            for(let i = 0; i < accNumArray.length; i++) {
                document.getElementById('account-list').innerHTML += `
                <option>${accNumArray[i]}</option>`
            }
            billFormOpen = true;
        } else {
            document.getElementById('form-area').innerHTML = ``
            billFormOpen = false;
        }
    } else {
        if(billFormOpen === false) {
            const accNumArray = [...accNumList];
            document.getElementById('form-area').innerHTML += `
            <label>Enter bill name: </label><input id="bill-name" type="text"><br>
            <label>Payment or deduction: </label>
            <select id="type-choice">
                <option>Bill</option>
                <option>Payment</option>
            </select><br>
            <label>Choose Date: </label><input id="bill-date" type="date"><br>
            <label>Amount to be paid: <label><input id="bill-amount" type="number" value=0><br>
            <label>Repeating: </label><input id="type-repeating" type="radio"><br>
            <label>Tied Account: </label><select id="account-list"></select><br>
            <label>Enter pin: </label><input id="cust-pin" type="number" value=0000>
            <button id="doc-bill" onclick="documentBill()">Submit</button>`
            for(let i = 0; i < accNumArray.length; i++) {
                document.getElementById('account-list').innerHTML += `
                <option>${accNumArray[i]}</option>`
            }
            billFormOpen = true;
        } else {
            document.getElementById('form-area').innerHTML = ``
            billFormOpen = false;
        }
    }
}

async function openBillDeletionForm() {
    if(billFormOpen) {
        document.getElementById('form-area').innerHTML = ``
        billFormOpen = false;
        if(!billDeletionFormOpen) {
            document.getElementById('form-area').innerHTML = ``
            document.getElementById('form-area').innerHTML = `
            <label>Name of bill to be deleted: </label><input id="deleted-bill" type=text><label> Pin: </label><input id="pin" type=number value=0000><button onclick="deleteBill()">Delete</button>`
            billDeletionFormOpen = true;
        } else {
            document.getElementById('form-area').innerHTML = ``
            billDeletionFormOpen = false;
        }
    } else {
        if(!billDeletionFormOpen) {
            document.getElementById('form-area').innerHTML = ``
            document.getElementById('form-area').innerHTML = `
            <label>Name of bill to be deleted: </label><input id="deleted-bill" type=text><label> Pin: </label><input id="pin" type=number value=0000><button onclick="deleteBill()">Delete</button>`
            billDeletionFormOpen = true;
        } else {
            document.getElementById('form-area').innerHTML = ``
            billDeletionFormOpen = false;
        }
    }
}

async function documentBill() {
    const billName = document.getElementById('bill-name').value;
    const billDate = document.getElementById('bill-date').value;
    const amount = Number(document.getElementById('bill-amount').value);
    const repeating = document.getElementById('type-repeating').checked;
    const originAccount = document.getElementById('account-list').value;
    const custPin = Number(document.getElementById('cust-pin').value);
    let billOccurrence = "";
    let type = "";

    if([billName, billDate, originAccount, document.getElementById('type-choice').value].includes("") || amount === 0 || custPin === 0) {
        document.getElementById('error-comfirmation').textContent = "Please fill in all fields";
        return;
    }

    if(repeating === true) {
        billOccurrence = "REPEATING"
    } else {
        billOccurrence = "ONE-TIME"
    }

    if(document.getElementById('type-choice').value === "Bill") {
        type = "DEDUCTION";
    } else {
        type = "PAYMENT";
    }

    const billOrPaymentPayload = {
        billName,
        type,
        billDate,
        amount,
        billOccurrence,
        originAccount,
        custPin
    }
    console.log(billOrPaymentPayload)
    try {
        const response = await fetch(`http://localhost:8080/web/bank/billsOrPayments/document`, {
            method: "POST",
            credentials: "include",
            headers: {
                "content-type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("accessToken")}`
            },
            body: JSON.stringify(billOrPaymentPayload)
        })

        if(response.status === 500) {
            console.log("ERROR");
            return;
        }

        if(response.status == 401) {
            await refresh();
            return documentBill()
        }

        const message = await response.text();
        document.getElementById('error-comfirmation').textContent = "Bill " + billName + " successfully added";
        await loadUserBillsAndPayments();
        console.log(message);

    } catch(ex) {
        console.log(ex);
    }
}

async function deleteBill() {
    const billName = document.getElementById('deleted-bill').value;
    const userPin = document.getElementById('pin').value;
    if(billName === "") {
        document.getElementById('error-comfirmation').textContent = "Please enbter the name of the bill or payment to be deleted";
        return;
    }
    try {
        const params = new URLSearchParams({
            custPin: userPin,
            billName: billName,
            username: username
        });
        const response = await fetch(`http://localhost:8080/web/bank/billsOrPayments/delete?${params}`, {
            method: "delete",
            credentials: "include",
            headers: {
                "Authorization": `Bearer ${localStorage.getItem("accessToken")}`
            }
        })

        if(response.status === 401) {
            await refresh();
            return deleteBill();
        } 

        if(response.status === 403) {
            const message = await response.text()
            document.getElementById('error-comfirmation').textContent = message;
            return;
        }

        if(response.status === 404) {
            const message = await response.text()
            document.getElementById('error-comfirmation').textContent = message;
            return;
        }

        if(!response.ok) {
            console.log("ERROR")
            return;
        }

        const message = await response.text()
        document.getElementById('error-comfirmation').textContent = message;
        await loadUserBillsAndPayments();
    } catch(ex) {
        console.log(ex);
    }
}

async function logout() {
    try {
        const response = await fetch(`http://localhost:8080/authenticate/logout/user`, {
            method: "POST",
            credentials: "include",
            headers: {
                "content-type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("accessToken")}`
            },
        })

        if(!response.ok) {
            console.log("ERROR")
        }

        //let badToken = await response.json()
        //console.log(badToken);
        localStorage.removeItem("accessToken");
        //localStorage.setItem("accessToken", badToken.token);
        window.location.href = "http://localhost:5500/index.html"
    } catch(ex) {
        console.log(ex)
    }
}

logoutButton.addEventListener("click", logout);