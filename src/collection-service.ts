import { XiaohongshuAPI } from './xiaohongshu-api';

/**
 * 小红书数据采集服务
 */
export class CollectionService {
  private api: XiaohongshuAPI;

  constructor(apiKey: string) {
    this.api = new XiaohongshuAPI(apiKey);
  }

  /**
   * 延迟函数
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 采集笔记
   */
  async collectNotes(
    keyword: string,
    userCookies: string,
    noteCount: number = 10, // 新增参数，控制笔记数量
    onProgress?: (progress: number, message: string) => void,
    onNewNotes?: (newNoteUrls: string[]) => Promise<void> // 新增回调函数，用于实时写入
  ): Promise<string[]> {
    onProgress?.(0, `开始采集关键词: ${keyword}`);
    
    try {
      // 第一步：创建搜索任务
      onProgress?.(10, `正在创建搜索任务...`);
      const searchResult = await this.api.createSearchTask(keyword, noteCount, userCookies);
      
      if (searchResult.success && searchResult.data?.task_id) {
        const taskId = searchResult.data.task_id;
        onProgress?.(20, `搜索任务已创建，任务ID: ${taskId}`);
        
        // 第二步：轮询查询任务状态
        const noteUrls = await this.pollTaskStatus(taskId, noteCount, onProgress, onNewNotes);
        
        if (noteUrls.length > 0) {
          onProgress?.(100, `采集完成，共获得 ${noteUrls.length} 条笔记链接`);
        } else {
          onProgress?.(100, `未搜索到相关笔记`);
        }
        
        return noteUrls;
      } else {
        onProgress?.(100, `创建搜索任务失败: ${searchResult.error}`);
        return [];
      }
      
    } catch (error) {
      onProgress?.(100, `采集出错: ${error}`);
      return [];
    }
  }

  /**
   * 轮询查询任务状态
   */
  private async pollTaskStatus(
    taskId: string,
    maxNoteCount: number = 10, // 新增参数，最大笔记数量
    onProgress?: (progress: number, message: string) => void,
    onNewNotes?: (newNoteUrls: string[]) => Promise<void>
  ): Promise<string[]> {
    const pollInterval = 20000; // 轮询间隔20秒
    const maxDuration = 30 * 60 * 1000; // 最大持续时间30分钟
    
    const startTime = Date.now();
    let attempt = 0;
    let noteUrls: string[] = [];
    
    while (Date.now() - startTime < maxDuration) {
      attempt++;
      const elapsedTime = Date.now() - startTime;
      const progress = 20 + Math.min((elapsedTime / maxDuration) * 80, 80);
      
      try {
        onProgress?.(progress, `正在查询任务状态 (第${attempt}次查询，已用时${Math.round(elapsedTime/1000)}秒)`);
        
        const statusResult = await this.api.queryTaskStatus(taskId);
        
        if (statusResult.success && statusResult.data) {
          const taskStatus = statusResult.data.task_status;
          
          // 提取笔记链接
          const currentNoteUrls = this.extractNoteUrls(statusResult.data);
          
          // 检查是否有新笔记
          const newNoteUrls = currentNoteUrls.filter(url => !noteUrls.includes(url));
          
          if (newNoteUrls.length > 0) {
            // 检查是否已达到最大笔记数量
            const remainingCount = maxNoteCount - noteUrls.length;
            if (remainingCount <= 0) {
              onProgress?.(100, `已达到目标数量 ${maxNoteCount} 条笔记，停止采集`);
              return noteUrls.slice(0, maxNoteCount); // 返回指定数量的笔记
            }
            
            // 只取剩余需要的笔记数量
            const notesToAdd = newNoteUrls.slice(0, remainingCount);
            
            // 更新总笔记列表
            noteUrls = [...noteUrls, ...notesToAdd];
            
            // 如果有新笔记，调用回调函数进行实时写入
            if (onNewNotes && notesToAdd.length > 0) {
              await onNewNotes(notesToAdd);
            }
            
            onProgress?.(progress, `发现 ${newNoteUrls.length} 条新笔记，实际添加 ${notesToAdd.length} 条，总计 ${noteUrls.length} 条`);
            
            // 再次检查是否已达到最大笔记数量
            if (noteUrls.length >= maxNoteCount) {
              onProgress?.(100, `已达到目标数量 ${maxNoteCount} 条笔记，停止采集`);
              return noteUrls.slice(0, maxNoteCount); // 返回指定数量的笔记
            }
          }
          
          if (taskStatus === 'completed') {
            onProgress?.(100, `任务完成，共获取 ${noteUrls.length} 条笔记链接`);
            return noteUrls;
          } else if (taskStatus === 'failed') {
            onProgress?.(100, `任务执行失败`);
            return noteUrls;
          }
        }
        
        await this.delay(pollInterval);
        
      } catch (error) {
        onProgress?.(progress, `查询任务状态出错: ${error}`);
        await this.delay(pollInterval);
      }
    }
    
    onProgress?.(100, `查询超时，获取到 ${noteUrls.length} 条笔记链接`);
    return noteUrls;
  }

  /**
   * 从任务结果中提取笔记链接
   */
  private extractNoteUrls(taskResult: any): string[] {
    const noteUrls: string[] = [];
    
    if (taskResult.xhs_note && Array.isArray(taskResult.xhs_note)) {
      taskResult.xhs_note.forEach((note: any) => {
        if (note.note_url) {
          noteUrls.push(note.note_url);
        }
      });
    }
    
    return noteUrls;
  }
}