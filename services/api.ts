import { SubmitPayload, ApiResponse, GetDataResponse, SaveSourcePayload, DefaultSourceSetting, AirdropApiResponse } from '../types';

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

export const fetchAirdropList = async (): Promise<string[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/airdropList`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    const list = data?.data;
    if (Array.isArray(list)) {
      return list
        .map((item: any) => {
          if (typeof item === 'string') return item;
          if (item && typeof item === 'object') {
            return item.username || item.user || item.name || item.account;
          }
          return null;
        })
        .filter((v: any): v is string => Boolean(v));
    }
    return [];
  } catch (error) {
    console.error("Fetch Airdrop List Error:", error);
    return [];
  }
};

export const fetchAirdropsData = async (): Promise<AirdropApiResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/airdropList`, {
      method: 'GET',
    });

    if (!response.ok) {
      // Fallback or throw, but let's just log and return empty
      console.warn(`External Airdrop Data Fetch failed: ${response.status}`);
      return { airdrops: [] };
    }

    const raw = await response.text();
    let parsed: any;

    try {
      parsed = JSON.parse(raw);
      // Handle double-encoded JSON (stringified JSON string)
      if (typeof parsed === 'string') {
        parsed = JSON.parse(parsed);
      }
    } catch (parseError) {
      console.error("Parse External Airdrop Data Error:", parseError);
      return { airdrops: [] };
    }

    if (Array.isArray(parsed)) {
      return { airdrops: parsed };
    }

    if (parsed && typeof parsed === 'object') {
      const airdrops = Array.isArray(parsed.airdrops) ? parsed.airdrops : [];
      return { ...parsed, airdrops };
    }

    return { airdrops: [] };
  } catch (error) {
    console.error("Fetch External Airdrop Data Error:", error);
    return { airdrops: [] };
  }
};
