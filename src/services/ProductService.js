/**
 * ProductService - Handles product-related API interactions
 */
class ProductService {
    constructor(request, baseURL) {
        this.request = request;
        this.baseURL = baseURL;
    }

    /**
     * Get all products
     */
    async getProducts(headers) {
        const response = await this.request.get(`${this.baseURL}/api/products`, {
            headers
        });
        const body = await response.json();
        return { response, body };
    }

    /**
     * Get a single product by ID
     */
    async getProduct(headers, productId) {
        const response = await this.request.get(`${this.baseURL}/api/products/${productId}`, {
            headers
        });
        const body = await response.json();
        return { response, body };
    }
}

module.exports = { ProductService };
