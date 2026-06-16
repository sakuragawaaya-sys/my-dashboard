import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

// Supabase クライアントを初期化
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// CSV を簡単にパースする関数（初心者向け）
function parseCSV(csvText: string) {
  const lines = csvText.split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '') continue; // 空行をスキップ

    const values = lines[i].split(',').map(v => v.trim());
    const row: any = {};

    headers.forEach((header, index) => {
      row[header] = values[index] || null;
    });

    rows.push(row);
  }

  return { headers, rows };
}

// POST エンドポイント
export async function POST(req: NextRequest) {
  try {
    // リクエストから FormData を取得
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'ファイルがアップロードされていません' },
        { status: 400 }
      );
    }

    // ファイルをテキストに変換
    const csvText = await file.text();

    // CSV をパース
    const { headers, rows } = parseCSV(csvText);

    console.log(`✅ CSV パース完了: ${rows.length} 行`);

    // Supabase にデータを保存（簡易版：最初の100行だけ）
    const dataToInsert = rows.slice(0, 100).map((row: any) => ({
      store_name: row['店舗'] || row['store_name'] || null,
      area: row['エリア'] || row['area'] || null,
      sales_current: parseFloat(row['売上税抜金額(円)'] || row['sales_current'] || 0),
      customers_current: parseInt(row['POS客数'] || row['customers_current'] || 0),
      sales_prior: parseFloat(row['売上税抜金額(円)(前期)'] || row['sales_prior'] || 0),
      customers_prior: parseInt(row['POS客数(前期)'] || row['customers_prior'] || 0),
      period: '202605', // 固定値
    }));

    // Supabase に INSERT
    const { error } = await supabase
      .from('sales_data')
      .insert(dataToInsert);

    if (error) {
      console.error('Supabase エラー:', error);
      return NextResponse.json(
        { error: `Supabase エラー: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `✅ ${dataToInsert.length} 行のデータを保存しました`,
      rowsInserted: dataToInsert.length,
    });

  } catch (error: any) {
    console.error('エラー:', error);
    return NextResponse.json(
      { error: `エラーが発生しました: ${error.message}` },
      { status: 500 }
    );
  }
}