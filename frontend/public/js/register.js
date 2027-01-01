const registerForm = document.getElementById("registerForm");
const usernameInput = document.getElementById("user");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("pass");
const confirmPasswordInput = document.getElementById("confirm");
const formMessage = document.getElementById("formMessage");
const submitButton = registerForm.querySelector(".submit");
const googleButton = document.getElementById("googleSignup");
const zohoButton = document.getElementById("zohoSignup");

registerForm.noValidate = true;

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
    submitButton.textContent = loading ? "Creating account..." : "Create Account";
};

const validateForm = (username, email, password, confirmPassword) => {
    if (!username || !email || !password || !confirmPassword) {
        return "Please fill in all fields";
    }

    if (username.length < 3) {
        return "Username must contain at least 3 characters";
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
        return "Please enter a valid email address";
    }

    if (password.length < 8) {
        return "Password must contain at least 8 characters";
    }

    if (password !== confirmPassword) {
        return "Passwords do not match";
    }

    return null;
};

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    clearMessage();

    const username = usernameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    const validationError = validateForm(username,email,password,confirmPassword);

    if (validationError) {
        showMessage(validationError);
        return;
    }

    setLoading(true);

    try {
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                email,
                password
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            showMessage(result.message || "Unable to create your account");
            return;
        }

        showMessage("Account created successfully. Redirecting...","success");

        registerForm.reset();

        setTimeout(() => {
            window.location.href = "/login";
        }, 1000);

    } 
    catch (error) {
        console.error("Registration error:", error);

        showMessage(
            "Unable to connect to the server. Please try again."
        );

    }
     finally {
        setLoading(false);
    }
});

usernameInput.addEventListener("input", clearMessage);
emailInput.addEventListener("input", clearMessage);
passwordInput.addEventListener("input", clearMessage);
confirmPasswordInput.addEventListener("input", clearMessage);

googleButton.addEventListener("click", () => {
    window.location.href = "/api/auth/google";
});

zohoButton.addEventListener("click", () => {
    window.location.href = "/api/auth/zoho";
});