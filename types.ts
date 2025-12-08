
export interface SubmitPayload {
  username: string;
  source?: number;
  balance: number;
  airdrop: number; // 0 or 1
  reportDate?: string; // Optional date field "MM-DD"
}

export interface SaveSourcePayload {
  username: string;
  defaultSource: number;
}

export interface DefaultSourceSetting {
  username: string;
  defaultSource: number;
}

export interface UserData {
  rank?: number;
  username: string;
  balance: number;
  // Accumulated source points
  source: number;
  airdrop: number;
  timestamp?: string;
  // Map of "MM/DD" -> point value
  historyMap?: Record<string, number>;
  avatar?: string; // Emoji avatar
  defaultSource?: number;
}

export interface ApiResponse {
  code: number;
  msg: string;
  data?: any;
}

export interface DailyUserInfo {
  user: string;
  source: number;
  balance: number;
}

export interface DailyReport {
  reportDate: string; // "MM-DD"
  userInfo: DailyUserInfo[];
}

export interface GetDataResponse {
  code: number;
  msg: string;
  data: DailyReport[];
}

export interface AirdropItem {
  token: string;
  points: string | number;
  amount: string | number;
  date: string; // yyyy-mm-dd
  time: string;
}

export interface AirdropApiResponse {
  airdrops: AirdropItem[];
  [key: string]: any;
}
