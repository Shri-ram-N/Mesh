const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("pass");
const formMessage = document.getElementById("formMessage");
const submitButton = loginForm.querySelector(".submit");
const googleButton = document.getElementById("googleLogin");
const zohoButton = document.getElementById("zohoLogin");

loginForm.noValidate = true;

const showMessage = (message, type = "error") => {
    formMessage.textContent = message;
    formMessage.className = `form-message ${type}-message`;
};

const clearMessage = () => {
    formMessage.textContent = "";
    formMessage.className = "form-message";
};

const setLoading = (loading) => {
    submitButton.disabled = loading;
    submitButton.textContent = loading ? "Signing in..." : "Sign In";
};

const validateForm = (email, password) => {
    if (!email || !password) {
        return "Please enter your email and password";
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
        return "Please enter a valid email address";
    }

    return null;
};

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    clearMessage();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    const validationError = validateForm(email, password);

    if (validationError) {
        showMessage(validationError);
        return;
    }

    setLoading(true);

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            credentials: "same-origin",
            body: JSON.stringify({
                email,
                password, 
                rememberMe: document.getElementById("check").checked
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            showMessage(result.message || "Invalid email or password");
            return;
        }

        showMessage("Login successful. Redirecting...", "success");

        window.location.href = "/";

    } 
    catch (error) {
        console.error("Login error:", error);

        showMessage("Unable to connect to the server. Please try again.");

    } 
    finally {
        setLoading(false);
    }
});

emailInput.addEventListener("input", clearMessage);
passwordInput.addEventListener("input", clearMessage);

googleButton.addEventListener("click", () => {
    window.location.href = "/api/auth/google";
});

zohoButton.addEventListener("click", () => {
    window.location.href = "/api/auth/zoho";
});