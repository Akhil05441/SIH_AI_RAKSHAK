import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000';

export const checkHealth = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/health`);
    return response.data;
  } catch (error) {
    return { status: "offline", model_active: false };
  }
};

export const predictTransaction = async (transactionData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/predict`, transactionData);
    return response.data;
  } catch (error) {
    console.error("API Prediction Error:", error);
    throw error;
  }
};