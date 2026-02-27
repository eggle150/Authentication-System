// Function to handle user registration
export function Signup(username, email, password) {
    // Retrieve existing users or initialize an empty array
    let users = JSON.parse(localStorage.getItem('users')) || [];
    
    // Check if the email is already registered
    const userExists = users.find(user => user.email === email);
    if (userExists) {
        alert("An account with this email already exists!");
        return false;
    }

    // Add new user to the array and save to localStorage
    users.push({ username, email, password });
    localStorage.setItem('users', JSON.stringify(users));
    return true;
}

// Function to handle user login
export function Login(email, password) {
    let users = JSON.parse(localStorage.getItem('users')) || [];
    
    // Find a matching user
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        // Save the authenticated user state
        const currentUser = { username: user.username, email: user.email };
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        return true;
    } else {
        alert("Invalid email or password!");
        return false;
    }
}

// Function to get the currently logged-in user
export function getCurrentUser() {
    return JSON.parse(localStorage.getItem('currentUser'));
}

// Function to handle logout
export function Logout() {
    // Remove the authenticated state and redirect
    localStorage.removeItem('currentUser');
    window.location.href = 'Login.html';
}