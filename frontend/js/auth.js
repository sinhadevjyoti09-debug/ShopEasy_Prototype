/**
 * ShopEasy Authentication Module
 * Handles login, registration, and logout functionality.
 */

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    if (loginForm) {
        setupLoginForm(loginForm);
    }

    if (registerForm) {
        setupRegisterForm(registerForm);
    }
});


/**
 * Setup login form validation and submission
 */
function setupLoginForm(form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = form.querySelector('#email').value.trim();
        const password = form.querySelector('#password').value;
        const submitBtn = form.querySelector('button[type="submit"]');
        const errorDiv = document.getElementById('form-error');

        // Clear previous errors
        clearFormErrors(form);
        if (errorDiv) errorDiv.style.display = 'none';

        // Validation
        let valid = true;

        if (!email || !isValidEmail(email)) {
            showFieldError(form.querySelector('#email'), 'Please enter a valid email address');
            valid = false;
        }

        if (!password || password.length < 6) {
            showFieldError(form.querySelector('#password'), 'Password must be at least 6 characters');
            valid = false;
        }

        if (!valid) return;

        // Submit
        submitBtn.disabled = true;
        submitBtn.textContent = 'Signing in...';

        try {
            const data = await API.login(email, password);
            API.saveAuth(data.token, data.user);
            showToast('Login successful! Welcome back.', 'success');
            
            // Redirect to homepage after short delay
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 500);
        } catch (error) {
            const message = error.error || 'Login failed. Please check your credentials.';
            if (errorDiv) {
                errorDiv.textContent = message;
                errorDiv.style.display = 'block';
            }
            showToast(message, 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Sign In';
        }
    });
}


/**
 * Setup registration form validation and submission
 */
function setupRegisterForm(form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = form.querySelector('#name').value.trim();
        const email = form.querySelector('#email').value.trim();
        const password = form.querySelector('#password').value;
        const confirmPassword = form.querySelector('#confirm-password').value;
        const submitBtn = form.querySelector('button[type="submit"]');
        const errorDiv = document.getElementById('form-error');

        // Clear previous errors
        clearFormErrors(form);
        if (errorDiv) errorDiv.style.display = 'none';

        // Validation
        let valid = true;

        if (!name || name.length < 2) {
            showFieldError(form.querySelector('#name'), 'Name must be at least 2 characters');
            valid = false;
        }

        if (!email || !isValidEmail(email)) {
            showFieldError(form.querySelector('#email'), 'Please enter a valid email address');
            valid = false;
        }

        if (!password || password.length < 6) {
            showFieldError(form.querySelector('#password'), 'Password must be at least 6 characters');
            valid = false;
        }

        if (password !== confirmPassword) {
            showFieldError(form.querySelector('#confirm-password'), 'Passwords do not match');
            valid = false;
        }

        if (!valid) return;

        // Submit
        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating account...';

        try {
            const data = await API.register(name, email, password);
            API.saveAuth(data.token, data.user);
            showToast('Account created successfully!', 'success');

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 500);
        } catch (error) {
            const message = error.error || 'Registration failed. Please try again.';
            if (errorDiv) {
                errorDiv.textContent = message;
                errorDiv.style.display = 'block';
            }
            showToast(message, 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create Account';
        }
    });
}


/**
 * Logout handler
 */
function logout() {
    API.clearAuth();
    showToast('Logged out successfully.', 'info');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 300);
}


/* ---- Form Helpers ---- */

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showFieldError(input, message) {
    if (!input) return;
    input.classList.add('error');
    let errorMsg = input.nextElementSibling;
    if (!errorMsg || !errorMsg.classList.contains('error-msg')) {
        errorMsg = document.createElement('div');
        errorMsg.className = 'error-msg';
        input.parentNode.insertBefore(errorMsg, input.nextSibling);
    }
    errorMsg.textContent = message;
    errorMsg.style.display = 'block';
}

function clearFormErrors(form) {
    form.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
    form.querySelectorAll('.error-msg').forEach(el => el.style.display = 'none');
}
