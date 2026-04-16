import { bitable, FieldType } from '@lark-base-open/js-sdk';

/**
 * 表格服务
 * 用于操作飞书多维表格
 */
export class TableService {
  private table: any;

  constructor(table: any) {
    this.table = table;
  }

  /**
   * 检查并创建必要的字段
   */
  async ensureRequiredFields(): Promise<{keywordFieldId: string, noteLinkFieldId: string}> {
    if (!this.table) {
      throw new Error('表格对象未初始化');
    }

    // 获取所有字段的元数据
    const fieldMetaList = await this.table.getFieldMetaList();
    
    // 查找关键词字段和笔记链接字段的ID
    let keywordFieldId = '';
    let noteLinkFieldId = '';
    
    for (const fieldMeta of fieldMetaList) {
      if (fieldMeta.name === '关键词') {
        keywordFieldId = fieldMeta.id;
      } else if (fieldMeta.name === '笔记链接') {
        noteLinkFieldId = fieldMeta.id;
      }
    }

    // 如果关键词字段不存在，则创建
    if (!keywordFieldId) {
      console.log('关键词字段不存在，正在创建...');
      const newKeywordField = await this.table.addField({
        type: FieldType.Text,
        name: '关键词'
      });
      // 调试：打印完整的字段对象
      console.log('新创建的关键词字段对象:', newKeywordField);
      // 正确获取字段ID - 根据飞书多维表格API文档
      keywordFieldId = newKeywordField.id;
      console.log('关键词字段创建成功，ID:', keywordFieldId);
    }

    // 如果笔记链接字段不存在，则创建
    if (!noteLinkFieldId) {
      console.log('笔记链接字段不存在，正在创建...');
      const newNoteLinkField = await this.table.addField({
        type: FieldType.Text,
        name: '笔记链接'
      });
      // 调试：打印完整的字段对象
      console.log('新创建的笔记链接字段对象:', newNoteLinkField);
      // 正确获取字段ID - 根据飞书多维表格API文档
      noteLinkFieldId = newNoteLinkField.id;
      console.log('笔记链接字段创建成功，ID:', noteLinkFieldId);
    }

    return { keywordFieldId, noteLinkFieldId };
  }

  /**
   * 初始化表格 - 在插件启动时调用，确保字段存在
   */
  async initializeTable(): Promise<void> {
    if (!this.table) {
      throw new Error('表格对象未初始化');
    }

    console.log('开始初始化表格字段...');
    
    try {
      // 确保必要的字段存在
      const { keywordFieldId, noteLinkFieldId } = await this.ensureRequiredFields();
      
      console.log('表格初始化完成 - 关键词字段ID:', keywordFieldId, '笔记链接字段ID:', noteLinkFieldId);
      
      // 验证字段ID是否有效
      if (!keywordFieldId || !noteLinkFieldId) {
        throw new Error('字段ID获取失败，请检查字段创建逻辑');
      }
      
      // 不返回任何值，符合Promise<void>类型
    } catch (error) {
      console.error('表格初始化失败:', error);
      throw error;
    }
  }

  /**
   * 写入笔记数据到表格（支持单次任务去重）
   */
  async writeNotes(keyword: string, noteUrls: string[], sessionProcessedUrls: Set<string> = new Set()): Promise<{successCount: number, skipCount: number, processedUrls: Set<string>}> {
    if (!this.table) {
      throw new Error('表格对象未初始化');
    }

    let successCount = 0;
    let skipCount = 0;
    const processedUrls = new Set(sessionProcessedUrls);

    try {
      // 检查并确保必要的字段存在
      const { keywordFieldId, noteLinkFieldId } = await this.ensureRequiredFields();
      
      console.log(`找到字段ID - 关键词: ${keywordFieldId}, 笔记链接: ${noteLinkFieldId}`);

      for (const noteUrl of noteUrls) {
        try {
          // 单次任务去重：检查当前会话中是否已处理过该笔记链接
          if (processedUrls.has(noteUrl)) {
            skipCount++;
            console.log(`跳过重复笔记（单次任务内）: ${noteUrl}`);
            continue;
          }

          // 创建新记录 - 使用字段ID进行写入
          try {
            // 使用字段ID进行写入
            await this.table.addRecord({
              fields: {
                [keywordFieldId]: keyword,
                [noteLinkFieldId]: noteUrl
              }
            });
            successCount++;
            processedUrls.add(noteUrl);
            console.log(`成功写入笔记: ${noteUrl}`);
          } catch (error) {
            // 如果直接字符串格式失败，尝试数组格式
            try {
              await this.table.addRecord({
                fields: {
                  [keywordFieldId]: [keyword],
                  [noteLinkFieldId]: [noteUrl]
                }
              });
              successCount++;
              processedUrls.add(noteUrl);
              console.log(`成功写入笔记: ${noteUrl}`);
            } catch (error2) {
              // 如果数组格式也失败，尝试对象格式
              try {
                await this.table.addRecord({
                  fields: {
                    [keywordFieldId]: { text: keyword },
                    [noteLinkFieldId]: { text: noteUrl }
                  }
                });
                successCount++;
                processedUrls.add(noteUrl);
                console.log(`成功写入笔记: ${noteUrl}`);
              } catch (error3) {
                console.error(`写入笔记失败: ${noteUrl}`, error3);
                console.error('字段值格式尝试失败，请检查字段类型');
              }
            }
          }
        } catch (error) {
          console.error(`处理笔记失败: ${noteUrl}`, error);
        }
      }
    } catch (error) {
      console.error('获取字段元数据失败:', error);
      throw error;
    }

    console.log(`写入完成: 成功 ${successCount} 条，跳过重复 ${skipCount} 条`);
    return { successCount, skipCount, processedUrls };
  }

  /**
   * 清空表格数据
   */
  async clearTable(): Promise<void> {
    if (!this.table) {
      throw new Error('表格对象未初始化');
    }

    try {
      // 获取所有记录的ID
      const recordIds = await this.table.getRecordIdList();
      
      if (recordIds.length === 0) {
        console.log('表格已为空，无需清空');
        return;
      }
      
      // 使用飞书JS SDK的正确删除方法 - 逐条删除
      for (let i = 0; i < recordIds.length; i++) {
        const recordId = recordIds[i];
        
        // 使用deleteRecord方法删除单条记录
        await this.table.deleteRecord(recordId);
        
        console.log(`已删除 ${i + 1}/${recordIds.length} 条记录`);
        
        // 添加短暂延迟，避免API限制
        if (i < recordIds.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
      
      console.log(`清空表格成功，删除了 ${recordIds.length} 条记录`);
    } catch (error) {
      console.error('清空表格失败:', error);
      throw error;
    }
  }
}