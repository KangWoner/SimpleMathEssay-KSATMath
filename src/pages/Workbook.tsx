import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/AuthContext';
import ReactMarkdown from 'react-markdown';
import { BookOpen, User, CheckCircle } from 'lucide-react';

const Workbook: React.FC = () => {
  const { user } = useAuth();
  const [sets, setSets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'learner' | 'grader'>('learner');

  useEffect(() => {
    const fetchSets = async () => {
      if (!user) return;
      try {
        const q = query(collection(db, 'generatedSets'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);
        setSets(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error('Error fetching workbooks:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSets();
  }, [user]);

  if (loading) {
    return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;
  }

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">워크북 제작</h1>
          <p className="text-gray-600">생성된 문제들을 학습자용과 채점자용으로 확인하고 인쇄할 수 있습니다.</p>
        </div>
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setViewMode('learner')}
            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${viewMode === 'learner' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <User className="w-4 h-4 mr-2" />
            학습자용
          </button>
          <button
            onClick={() => setViewMode('grader')}
            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${viewMode === 'grader' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            채점자용
          </button>
        </div>
      </div>

      {sets.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">저장된 문제가 없습니다</h3>
          <p className="text-gray-500 mt-1">문제 생성 메뉴에서 문제를 만들고 워크북에 저장해보세요.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {sets.map((set, index) => (
            <div key={set.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden print:shadow-none print:border-none print:mb-12">
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                <h3 className="font-bold text-gray-800">
                  문제 {index + 1}. [{set.targetUniv}] {set.subject} - {set.unit} (난이도: {set.difficulty})
                </h3>
                <span className="text-xs text-gray-500">{new Date(set.createdAt).toLocaleDateString()}</span>
              </div>
              
              <div className="p-6">
                <div className="prose max-w-none mb-8">
                  <ReactMarkdown>{set.problem}</ReactMarkdown>
                </div>

                {viewMode === 'learner' ? (
                  <div className="mt-8 border-t-2 border-dashed border-gray-300 pt-4">
                    <p className="text-sm text-gray-400 text-center">[ 풀이 공간 ]</p>
                    <div className="h-64"></div>
                  </div>
                ) : (
                  <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-gray-200 pt-6">
                    <div className="bg-green-50 rounded-lg p-4 border border-green-100">
                      <h4 className="font-bold text-green-800 mb-3 flex items-center">
                        <CheckCircle className="w-4 h-4 mr-2" /> 모범 답안
                      </h4>
                      <div className="prose prose-sm prose-green max-w-none">
                        <ReactMarkdown>{set.solution}</ReactMarkdown>
                      </div>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-4 border border-purple-100">
                      <h4 className="font-bold text-purple-800 mb-3 flex items-center">
                        <CheckCircle className="w-4 h-4 mr-2" /> 채점 루브릭
                      </h4>
                      <div className="prose prose-sm prose-purple max-w-none">
                        <ReactMarkdown>{set.rubric}</ReactMarkdown>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Workbook;
