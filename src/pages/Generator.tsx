import React, { useState } from 'react';
import { ai } from '../lib/gemini';
import { Type } from '@google/genai';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/AuthContext';
import ReactMarkdown from 'react-markdown';
import { Loader2, Save } from 'lucide-react';

const Generator: React.FC = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    targetUniv: '',
    subject: '',
    unit: '',
    difficulty: '중',
    csatData: '',
    univData: ''
  });
  const [generatedData, setGeneratedData] = useState<{problem: string, solution: string, rubric: string} | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleGenerate = async () => {
    if (!formData.targetUniv || !formData.subject || !formData.csatData || !formData.univData) {
      setError('모든 필수 항목을 입력해주세요.');
      return;
    }

    setLoading(true);
    setError('');
    setGeneratedData(null);
    setSaved(false);

    try {
      const prompt = `수능/모의고사 데이터: ${formData.csatData}
목표 대학 기출문제: ${formData.univData}
목표 대학: ${formData.targetUniv}
과목: ${formData.subject}
단원: ${formData.unit}
난이도: ${formData.difficulty}

위 데이터를 바탕으로 ${formData.targetUniv}의 약술형 논술 유형에 완벽히 맞는 문제를 1개 출제해주세요.
문제는 ${formData.subject}의 ${formData.unit} 단원에 해당하며, 난이도는 '${formData.difficulty}' 수준이어야 합니다.
또한, 이 문제에 대한 단계별 모범 답안과 채점 기준(루브릭)을 작성해주세요. 채점 기준은 각 단계별 배점을 포함해야 합니다.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              problem: { type: Type.STRING, description: '출제된 문제 내용 (Markdown)' },
              solution: { type: Type.STRING, description: '모범 답안 및 단계별 해설 (Markdown)' },
              rubric: { type: Type.STRING, description: '채점 기준 및 루브릭 (Markdown, 각 단계별 배점 포함)' }
            },
            required: ['problem', 'solution', 'rubric']
          }
        }
      });

      const resultText = response.text;
      if (resultText) {
        const parsed = JSON.parse(resultText);
        setGeneratedData(parsed);
      }
    } catch (err: any) {
      console.error('Error generating:', err);
      setError('문제 생성 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !generatedData) return;
    
    try {
      await addDoc(collection(db, 'generatedSets'), {
        id: crypto.randomUUID(),
        userId: user.uid,
        ...formData,
        ...generatedData,
        createdAt: new Date().toISOString(),
      });
      setSaved(true);
    } catch (err) {
      console.error('Error saving:', err);
      setError('저장 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">기출문제 분석 및 문제/루브릭 생성</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">출제 설정</h2>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">목표 대학 *</label>
              <input type="text" name="targetUniv" value={formData.targetUniv} onChange={handleInputChange} placeholder="예: 가천대" className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">과목 *</label>
              <input type="text" name="subject" value={formData.subject} onChange={handleInputChange} placeholder="예: 수학 I" className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">단원</label>
              <input type="text" name="unit" value={formData.unit} onChange={handleInputChange} placeholder="예: 삼각함수" className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">난이도</label>
              <select name="difficulty" value={formData.difficulty} onChange={handleInputChange} className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                <option value="상">상</option>
                <option value="중">중</option>
                <option value="하">하</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">5개년 수능/모의고사 출제 경향 및 핵심 문제 *</label>
            <textarea name="csatData" value={formData.csatData} onChange={handleInputChange} className="w-full h-32 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none text-sm" placeholder="수능 및 모의고사 기출문제 텍스트나 핵심 개념을 입력하세요..." />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">목표 대학 기출문제 *</label>
            <textarea name="univData" value={formData.univData} onChange={handleInputChange} className="w-full h-32 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none text-sm" placeholder="해당 대학교의 과거 약술형 논술 기출문제를 입력하세요..." />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full flex items-center justify-center px-4 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> 분석 및 생성 중...</> : '맞춤형 문제 및 루브릭 생성'}
          </button>
        </div>

        <div className="bg-gray-50 rounded-xl border border-gray-200 p-6 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">생성 결과</h2>
            {generatedData && (
              <button
                onClick={handleSave}
                disabled={saved}
                className="flex items-center px-3 py-1.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                <Save className="w-4 h-4 mr-1.5" />
                {saved ? '저장됨' : '워크북에 저장'}
              </button>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto bg-white rounded-lg border border-gray-200 p-4">
            {generatedData ? (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-blue-800 mb-2 pb-1 border-b border-blue-100">문제</h3>
                  <div className="prose prose-sm max-w-none"><ReactMarkdown>{generatedData.problem}</ReactMarkdown></div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-green-800 mb-2 pb-1 border-b border-green-100">모범 답안</h3>
                  <div className="prose prose-sm max-w-none"><ReactMarkdown>{generatedData.solution}</ReactMarkdown></div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-purple-800 mb-2 pb-1 border-b border-purple-100">채점 루브릭</h3>
                  <div className="prose prose-sm max-w-none"><ReactMarkdown>{generatedData.rubric}</ReactMarkdown></div>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm text-center">
                좌측에서 데이터를 입력하고<br/>생성 버튼을 누르면 결과가 여기에 표시됩니다.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Generator;
