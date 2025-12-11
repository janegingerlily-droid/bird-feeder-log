
export const submitFeedingLog = async (url, data) => {
    try {
        // We strictly use the user provided URL
        // Sending as text/plain to avoid CORS preflight issues commonly with GAS
        const response = await fetch(url, {
            method: "POST",
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error(`Network response was not ok: ${response.status}`);
        }

        const result = await response.json();
        return result;
    } catch (error) {
        console.error("Error submitting log:", error);
        throw error;
    }
};

export const fetchHistory = async (url) => {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch history');
        return await response.json();
    } catch (error) {
        console.error("Error fetching history:", error);
        throw error;
    }
};

export const fetchStats = async (url) => {
    try {
        const response = await fetch(`${url}?action=stats`);
        if (!response.ok) throw new Error('Failed to fetch stats');
        return await response.json();
    } catch (error) {
        console.error("Error fetching stats:", error);
        throw error;
    }
};
