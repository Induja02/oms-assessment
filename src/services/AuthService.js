class AuthService {
    constructor(request, baseURL) {
        this.request = request;
        this.baseURL = baseURL;
        this.token = null;
    }

    async login(email, password) {
        try {
            const response = await this.request.post(`${this.baseURL}/api/auth/login`, {
                data: { email, password }
            });
            const body = await response.json();

            if (response.ok() && body.token) {
                this.token = body.token;
            }

            return { response, body };
        } catch (error) {
            throw new Error(`Login failed for ${email}: ${error.message}`);
        }
    }

    async logout() {
        try {
            const response = await this.request.post(`${this.baseURL}/api/auth/logout`, {
                headers: this.getAuthHeaders()
            });
            const body = await response.json();
            this.token = null;
            return { response, body };
        } catch (error) {
            throw new Error(`Logout failed: ${error.message}`);
        }
    }

    getAuthHeaders() {
        if (!this.token) {
            throw new Error('No auth token available — login first');
        }
        return {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
        };
    }

    isAuthenticated() {
        return this.token !== null;
    }
}

module.exports = { AuthService };
