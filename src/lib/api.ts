// src/lib/api.ts

/**
 * A utility function to create authorized headers for API requests.
 * It retrieves the auth token from localStorage.
 * @returns {HeadersInit} A Headers object with the Authorization bearer token.
 */
function getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('authToken');
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
}

/**
 * A wrapper around the native fetch function that automatically includes
 * authorization headers for requests to our API.
 * @param {string} url - The URL to fetch.
 * @param {RequestInit} options - The options for the fetch request.
 * @returns {Promise<Response>} A promise that resolves to the fetch response.
 */
export async function authorizedFetch(url: string, options: RequestInit = {}): Promise<Response> {
    const headers = getAuthHeaders();
    
    const fetchOptions: RequestInit = {
        ...options,
        headers: {
            ...headers,
            ...options.headers,
        },
    };

    const response = await fetch(url, fetchOptions);

    // If the token is expired or invalid, the middleware will return a 401.
    // We can handle this globally here by redirecting to the login page.
    if (response.status === 401) {
        localStorage.removeItem('authToken');
        // Check if we are in the browser environment before using window
        if (typeof window !== 'undefined') {
            window.location.href = '/login';
        }
    }

    return response;
}
