import React, { useState, useRef, useEffect } from 'react';
import { ai } from '../lib/gemini';
import { collection, addDoc, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/AuthContext';
import ReactMarkdown from 'react-markdown';
import { Loader2, Upload, CheckSquare } from 'lucide-react';

const Grader: React.FC = () => {
  const { user } = useAuth();
  const [sets, setSets] = useState<any[]>([]);
  const [selectedSetId, setSelectedSetId] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchSets = async () => {
      if (!user) return;
      try {
        const q = query(collection(db, 'generatedSets'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        setSets(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error('Error fetching sets:', err);
      }
    };
    fetchSets();
  }, [user]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setImagePreview(base64String);
        const base64Data = base64String.split(',')[1];
        setImageBase64(base64Data);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGrade = async () => {
    if (!selectedSetId) {
      setError('채점할 문제를 선택해주세요.');
      return;
    }
    if (!imageBase64) {
      setError('학생의 답안지 이미지를 업로드해주세요.');
      return;
    }

    setLoading(true);
    setError('');
    setFeedback('');

    const selectedSet = sets.find(s => s.id === selectedSetId);

    try {
      const prompt = `다음은 학생의 약술형 논술 답안지 이미지입니다.
문제: ${selectedSet.problem}
채점 기준(루브릭): ${selectedSet.rubric}

이 채점 기준을 바탕으로 학생의 답안을 채점하고 다음 항목을 포함하여 상세한 피드백을 작성해주세요:
1. 단계별 채점 결과 및 총점 (루브릭 기준)
2. 학생 답안의 장점
3. 학생 답안의 단점 및 오류 분석
4. 피드백 및 조언
5. 향후 재학습 방안 (추천 학습 방향)

각 항목의 제목을 명확히 하여 Markdown 형식으로 보기 좋게 정리해주세요.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: {
          parts: [
            { text: prompt },
            { inlineData: { data: imageBase64, mimeType: 'image/jpeg' } },
          ],
        },
      });

      const resultText = response.text;
      if (resultText) {
        setFeedback(resultText);

        if (user) {
          await addDoc(collection(db, 'gradingResults'), {
            id: crypto.randomUUID(),
            userId: user.uid,
            setId: selectedSetId,
            studentAnswerImage: imagePreview,
            feedback: resultText,
            createdAt: new Date().toISOString(),
          });
        }
      }
    } catch (err: any) {
      console.error('Error grading:', err);
      setError('채점 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">AI 채점 및 피드백</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              채점할 문제 선택:
            </label>
            <select
              value={selectedSetId}
              onChange={(e) => setSelectedSetId(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
            >
              <option value="">-- 워크북에서 문제 선택 --</option>
              {sets.map((set) => (
                <option key={set.id} value={set.id}>
                  [{set.targetUniv}] {set.subject} - {set.unit}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              학생 답안지 업로드:
            </label>
            
            <div 
              className="mt-2 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-purple-500 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="space-y-1 text-center">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="mx-auto h-64 object-contain" />
                ) : (
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                )}
                <div className="flex text-sm text-gray-600 justify-center mt-4">
                  <span className="relative cursor-pointer bg-white rounded-md font-medium text-purple-600 hover:text-purple-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-purple-500">
                    <span>이미지 업로드</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="sr-only"
                      onChange={handleImageUpload}
                    />
                  </span>
                </div>
              </div>
            </div>
            
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
            
            <div className="mt-6 flex justify-end">
              <button
                onClick={handleGrade}
                disabled={loading || !selectedSetId || !imageBase64}
                className="w-full flex items-center justify-center px-6 py-3 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    AI 채점 및 분석 중...
                  </>
                ) : (
                  '답안 채점 및 피드백 생성'
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {feedback ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 h-full">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 border-b border-gray-200 pb-4 flex items-center">
                <CheckSquare className="w-6 h-6 mr-2 text-purple-600" />
                종합 채점 리포트
              </h2>
              <div className="prose prose-purple max-w-none">
                <ReactMarkdown>{feedback}</ReactMarkdown>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-xl border border-gray-200 p-6 h-full flex flex-col items-center justify-center text-gray-400 min-h-[500px]">
              <CheckSquare className="w-16 h-16 mb-4 opacity-50" />
              <p className="text-center">문제를 선택하고 학생의 답안지를 업로드하면<br/>AI가 루브릭에 맞춰 채점하고 상세한 피드백을 제공합니다.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Grader;
