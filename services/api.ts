import { SubmitPayload, ApiResponse, GetDataResponse, SaveSourcePayload, DefaultSourceSetting } from '../types';

const API_BASE_URL = 'https://webfeng.org/alpha';

export const submitReport = async (payload: SubmitPayload): Promise<ApiResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("API Submission Error:", error);
    throw error;
  }
};

export const fetchDashboardData = async (): Promise<GetDataResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/getData`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Fetch Data Error:", error);
    throw error;
  }
};

export const saveDefaultSource = async (payload: SaveSourcePayload): Promise<ApiResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/saveSource`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Save Default Source Error:", error);
    throw error;
  }
};

export const fetchDefaultSources = async (): Promise<DefaultSourceSetting[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/getSource`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (data && data.code === 200 && Array.isArray(data.data)) {
      return data.data as DefaultSourceSetting[];
    }
    return [];
  } catch (error) {
    console.error("Fetch Default Sources Error:", error);
    return [];
  }
};
