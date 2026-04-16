import React, { useState, useEffect } from 'react';
import { Button, Input, message, Progress, Space, Typography, Card } from 'antd';
import { SearchOutlined, ClearOutlined } from '@ant-design/icons';
import { bitable } from '@lark-base-open/js-sdk';
import { TableService } from './table-service';
import { CollectionService } from './collection-service';
import { CONFIG } from './config';

const { Title, Text } = Typography;
const { TextArea } = Input;

const App: React.FC = () => {
  const [keyword, setKeyword] = useState<string>('');
  const [userCookies, setUserCookies] = useState<string>('');
  const [apiKey, setApiKey] = useState<string>(''); // 新增：API密钥输入
  const [noteCountInput, setNoteCountInput] = useState<string>('10'); // 默认10条
  const [isCollecting, setIsCollecting] = useState<boolean>(false);
  const [isClearing, setIsClearing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [messageText, setMessageText] = useState<string>('');
  const [isInitialized, setIsInitialized] = useState<boolean>(false);

  // 组件挂载时初始化表格
  useEffect(() => {
    const initializeTable = async () => {
      try {
        console.log('开始初始化表格...');
        
        // 获取表格
        const table = await bitable.base.getActiveTable();
        if (!table) {
          console.warn('未找到表格，将在后续操作中重新获取');
          setIsInitialized(true);
          return;
        }

        // 创建表格服务并初始化
        const tableService = new TableService(table);
        await tableService.initializeTable();
        
        console.log('表格初始化完成');
        setIsInitialized(true);
        
      } catch (error) {
        console.error('表格初始化过程中出现异常:', error);
        // 不显示错误提示，因为字段创建过程中的错误可能是正常的
        // 让后续操作自行处理表格初始化
        setIsInitialized(true); // 标记为已初始化，避免阻塞后续操作
      }
    };

    initializeTable();
  }, []);

  // 开始采集
  const handleCollect = async () => {
    if (!keyword.trim()) {
      message.warning('请输入关键词');
      return;
    }

    if (!userCookies.trim()) {
      message.warning('请输入用户Cookie');
      return;
    }

    if (!apiKey.trim()) {
      message.warning('请输入AIZNT API密钥');
      return;
    }

    // 获取笔记数量，默认为10
    let noteCount = parseInt(noteCountInput) || 10;
    
    // 添加判定条件：当笔记数量在1-100之间时正常执行，其他值均默认为10
    if (noteCount < 1 || noteCount > 100) {
      message.warning('笔记数量必须在1-100之间，已自动设置为10');
      noteCount = 10;
    }

    setIsCollecting(true);
    setProgress(0);
    setMessageText('开始采集...');

    try {
      // 获取表格
      const table = await bitable.base.getActiveTable();
      if (!table) {
        throw new Error('未找到表格');
      }

      // 创建服务
      const collectionService = new CollectionService(apiKey.trim());
      const tableService = new TableService(table);

      // 单次任务去重：跟踪已处理的笔记链接
      let sessionProcessedUrls = new Set<string>();

      // 实时写入新笔记的回调函数（支持单次任务去重）
      const handleNewNotes = async (newNoteUrls: string[]) => {
        if (newNoteUrls.length > 0) {
          const result = await tableService.writeNotes(keyword.trim(), newNoteUrls, sessionProcessedUrls);
          sessionProcessedUrls = result.processedUrls;
          console.log(`实时写入 ${newNoteUrls.length} 条新笔记，成功 ${result.successCount} 条，跳过重复 ${result.skipCount} 条`);
        }
      };

      // 执行采集（支持实时写入）
      const noteUrls = await collectionService.collectNotes(
        keyword.trim(),
        userCookies.trim(),
        noteCount, // 传入笔记数量参数
        (progress, message) => {
          setProgress(progress);
          setMessageText(message);
        },
        handleNewNotes // 传入实时写入回调函数
      );

      // 最终确认写入结果
      if (noteUrls.length > 0) {
        message.success(`采集完成，共获得 ${noteUrls.length} 条笔记`);
      } else {
        message.warning('未采集到有效数据');
      }

    } catch (error) {
      console.error('采集失败:', error);
      message.error(`采集失败: ${error}`);
    } finally {
      setIsCollecting(false);
      setProgress(0);
      setMessageText('');
    }
  };

  // 清空表格
  const handleClearTable = async () => {
    setIsClearing(true);
    try {
      const table = await bitable.base.getActiveTable();
      if (!table) {
        throw new Error('未找到表格');
      }

      const tableService = new TableService(table);
      await tableService.clearTable();
      message.success('表格已清空');
    } catch (error) {
      console.error('清空表格失败:', error);
      message.error('清空表格失败');
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '600px', margin: '0 auto' }}>
      <Title level={2}>小红书数据采集工具</Title>
      
      <Card title="采集设置" style={{ marginBottom: 24 }}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Text strong>AIZNT API密钥</Text>
            <Input.Password
              placeholder="请输入AIZNT API密钥"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              disabled={isCollecting}
            />
          </div>
          
          <div>
            <Text strong>关键词</Text>
            <Input
              placeholder="请输入关键词"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              disabled={isCollecting}
            />
          </div>
          
          <div>
            <Text strong>用户Cookie</Text>
            <TextArea
              rows={2}
              placeholder="请输入小红书用户Cookie"
              value={userCookies}
              onChange={(e) => setUserCookies(e.target.value)}
              disabled={isCollecting}
            />
          </div>
          
          <div>
            <Text strong>笔记数量（最大100）</Text>
            <Input
              type="number"
              min="1"
              max="100"
              placeholder="请输入需要获取的笔记数量"
              value={noteCountInput}
              onChange={(e) => setNoteCountInput(e.target.value)}
              disabled={isCollecting}
            />
          </div>
          
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={handleCollect}
            loading={isCollecting}
            disabled={!isInitialized || !apiKey.trim() || !keyword.trim() || !userCookies.trim() || !noteCountInput.trim()}
            style={{ width: '100%' }}
          >
            {isInitialized ? '开始采集' : '初始化中...'}
          </Button>
        </Space>
      </Card>

      {isCollecting && (
        <Card title="采集进度" style={{ marginBottom: 24 }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Progress percent={Math.round(progress)} status="active" />
            <Text type="secondary">{messageText}</Text>
          </Space>
        </Card>
      )}

      <Card title="表格操作">
        <Button
          type="default"
          icon={<ClearOutlined />}
          onClick={handleClearTable}
          loading={isClearing}
          danger
          style={{ width: '100%' }}
        >
          清空表格
        </Button>
      </Card>
    </div>
  );
};

export default App;