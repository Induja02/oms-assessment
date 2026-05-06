/**
 * AuthService - Handles authentication API interactions
 */
class AuthService {
    constructor(request, baseURL) {
        this.request = request;
        this.baseURL = baseURL;
        this.token = null;
    }

    /**
     * Login with credentials and store token
     */
    async login(email, password) {
        const response = await this.request.post(`${this.baseURL}/api/auth/login`, {
            data: { email, password }
        });
        const body = await response.json();

        if (response.ok() && body.token) {
            this.token = body.token;
        }

        return { response, body };
    }

    /**
     * Logout and clear token
     */
    async logout() {
        const response = await this.request.post(`${this.baseURL}/api/auth/logout`, {
            headers: this.getAuthHeaders()
        });
        const body = await response.json();
        this.token = null;
        return { response, body };
    }

    /**
     * Get authorization headers with current token
     */
    getAuthHeaders() {
        return {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
        };
    }

    /**
     * Check if currently authenticated
     */
    isAuthenticated() {
        return this.token !== null;
    }
}

module.exports = { AuthService };
