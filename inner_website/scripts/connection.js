async function authenticate() {
    const endpoint = 'http://localhost:8080/authenticate/login/user';
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    if(username === "" || password === "") {
        document.getElementById('error-field').innerText = "Please fill out all fields"
    }
    const loginRequest = {
        username: username,
        password: password
    };

    

    try {
        const response = await fetch(endpoint, {
            method: "POST",
            credentials: "include",
            headers: {
                    "Content-type": "application/json"
                },
                body: JSON.stringify(loginRequest)
            });
        if(response.status === 401) {
            console.log("ERROR")
            document.getElementById('error-field').innerText = "Credentials incorrect";
        } else if(response.status === 403) {
            document.getElementById('error-field').innerText = "Account Locked please contact administrator";
        } else if(response.status === 503) {
            document.getElementById('error-field').innerText = "Server Unavaliable";
        }

        const data = await response.json();
        console.log(data)
        localStorage.setItem("accessToken", data.token);

        window.location.href = "http://localhost:5500/inner_website/home.html";
    } catch(ex) {
        console.log("FETCH FAILED" + ex)
    }
}