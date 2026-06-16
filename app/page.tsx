'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

// Supabase クライアントを初期化
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface SalesData {
  id: number;
  store_name: string;
  area: string;
  sales_current: number;
  customers_current: number;
  sales_prior: number;
  customers_prior: number;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [data, setData] = useState<SalesData[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Supabase からデータを取得
  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: salesData, error } = await supabase
          .from('sales_data')
          .select('*')
          .limit(100);

        if (error) throw error;
        setData(salesData || []);
      } catch (error: any) {
        console.error('データ取得エラー:', error);
      } finally {
        setLoadingData(false);
      }
    };

    fetchData();
  }, []);

  // CSV アップロード処理
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setUploadMessage('❌ ファイルを選択してください');
      return;
    }

    setLoading(true);
    setUploadMessage('📤 アップロード中...');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        setUploadMessage(`✅ ${result.message}`);
        setFile(null);
        // データを再取得
        const { data: newData } = await supabase
          .from('sales_data')
          .select('*')
          .limit(100);
        setData(newData || []);
      } else {
        setUploadMessage(`❌ エラー: ${result.error}`);
      }
    } catch (error: any) {
      setUploadMessage(`❌ エラーが発生しました: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // KPI 計算
  const totalSales = data.reduce((sum, row) => sum + (row.sales_current || 0), 0);
  const totalCustomers = data.reduce((sum, row) => sum + (row.customers_current || 0), 0);
  const avgUnitPrice = totalCustomers > 0 ? totalSales / totalCustomers : 0;
  const yoyRatio = data.reduce((sum, row) => {
    if (row.sales_prior > 0) {
      return sum + ((row.sales_current / row.sales_prior) * 100);
    }
    return sum;
  }, 0) / (data.length || 1);

  return (
    <div style={{ padding: '40px', maxWidth: '1200px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h1>📊 実績ダッシュボード</h1>

      {/* アップロードセクション */}
      <section style={{ backgroundColor: '#f5f5f5', padding: '20px', borderRadius: '8px', marginBottom: '30px' }}>
        <h2>📤 CSV アップロード</h2>
        <div>
          <label>
            <strong>CSV ファイルを選択：</strong>
          </label>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            style={{ marginTop: '10px', display: 'block' }}
          />
          {file && <p>✅ 選択ファイル: {file.name}</p>}
        </div>

        <button
          onClick={handleUpload}
          disabled={loading}
          style={{
            marginTop: '15px',
            padding: '10px 20px',
            fontSize: '16px',
            backgroundColor: loading ? '#ccc' : '#1a6bbf',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? '🔄 処理中...' : '📤 アップロード'}
        </button>

        {uploadMessage && (
          <p style={{ marginTop: '15px', padding: '10px', backgroundColor: uploadMessage.includes('✅') ? '#e6f5f0' : '#fde8e8', borderRadius: '6px' }}>
            {uploadMessage}
          </p>
        )}
      </section>

      {/* KPI セクション */}
      {!loadingData && data.length > 0 && (
        <section style={{ marginBottom: '30px' }}>
          <h2>📈 KPI サマリー</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '15px' }}>
            <div style={{ backgroundColor: '#e8f0fb', padding: '20px', borderRadius: '8px' }}>
              <div style={{ fontSize: '12px', color: '#666' }}>売上合計</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1a6bbf' }}>
                ¥{(totalSales / 1000000).toFixed(2)}M
              </div>
            </div>
            <div style={{ backgroundColor: '#e6f5f0', padding: '20px', borderRadius: '8px' }}>
              <div style={{ fontSize: '12px', color: '#666' }}>顧客数</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#0e8a6e' }}>
                {totalCustomers.toLocaleString()}
              </div>
            </div>
            <div style={{ backgroundColor: '#fff3e8', padding: '20px', borderRadius: '8px' }}>
              <div style={{ fontSize: '12px', color: '#666' }}>客単価</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#c55a10' }}>
                ¥{avgUnitPrice.toLocaleString('ja-JP', { maximumFractionDigits: 0 })}
              </div>
            </div>
            <div style={{ backgroundColor: '#f0eafa', padding: '20px', borderRadius: '8px' }}>
              <div style={{ fontSize: '12px', color: '#666' }}>昨対比（平均）</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#7c5cbf' }}>
                {yoyRatio.toFixed(1)}%
              </div>
            </div>
          </div>
        </section>
      )}

      {/* データテーブル */}
      {loadingData ? (
        <p>📥 データを読み込み中...</p>
      ) : data.length === 0 ? (
        <p>📭 データがありません。CSV をアップロードしてください。</p>
      ) : (
        <section>
          <h2>📋 データテーブル</h2>
          <div style={{ overflowX: 'auto', marginTop: '15px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ backgroundColor: '#e4ecf6', borderBottom: '2px solid #b8cef0' }}>
                  <th style={{ padding: '12px', textAlign: 'left' }}>店舗</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>エリア</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>売上（今期）</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>顧客数（今期）</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>売上（前期）</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>昨対比</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, index) => {
                  const yoy = row.sales_prior > 0 ? (row.sales_current / row.sales_prior) * 100 : 0;
                  return (
                    <tr key={index} style={{ borderBottom: '1px solid #e0e0e0', backgroundColor: index % 2 === 0 ? '#fff' : '#f9f9f9' }}>
                      <td style={{ padding: '12px' }}>{row.store_name}</td>
                      <td style={{ padding: '12px' }}>{row.area}</td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>¥{row.sales_current.toLocaleString()}</td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>{row.customers_current}</td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>¥{row.sales_prior.toLocaleString()}</td>
                      <td style={{ padding: '12px', textAlign: 'right', fontWeight: 'bold', color: yoy >= 100 ? '#0e8a6e' : '#b81c1c' }}>
                        {yoy.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}