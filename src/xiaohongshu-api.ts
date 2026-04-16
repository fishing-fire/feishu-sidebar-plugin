import axios from 'axios';
import { CONFIG } from './config';

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

export class XiaohongshuAPI {
  private apiKey: string;
  private baseUrl: string = CONFIG.API.BASE_URL;
  private timeout: number = CONFIG.API.TIMEOUT;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * 创建搜索任务
   */
  async createSearchTask(keyword: string, maxNotes: number = 10, userCookies: string = ''): Promise<ApiResponse> {
    try {
      const response = await axios({
        method: 'POST',
        url: `${this.baseUrl}/xhs/v1/search`,
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        data: {
          "keywords": keyword,
          "max_notes": maxNotes,
          "user_cookies": userCookies
        },
        timeout: this.timeout
      });

      if (response.data && (response.data.code === 0 || response.data.status === 'pending')) {
        return {
          success: true,
          data: response.data
        };
      } else {
        return {
          success: false,
          error: response.data?.msg || '创建搜索任务失败'
        };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || '网络请求失败'
      };
    }
  }

  /**
   * 查询任务状态
   */
  async queryTaskStatus(taskId: string): Promise<ApiResponse> {
    try {
      const response = await axios({
        method: 'GET',
        url: `${this.baseUrl}/xhs/v1/task/${taskId}/data`,
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: this.timeout
      });

      if (response.data && response.data.task_status) {
        return {
          success: true,
          data: response.data
        };
      } else {
        return {
          success: false,
          error: response.data?.msg || '查询任务状态失败'
        };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || '网络请求失败'
      };
    }
  }
}