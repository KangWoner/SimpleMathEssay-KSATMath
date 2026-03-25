import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/AuthContext';
import { Link } from 'react-router-dom';
import { FileText, BookOpen, CheckSquare, MessageSquare } from 'lucide-react';

const Home: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ sets: 0, gradings: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;
      try {
        const setsQuery = query(collection(db, 'generatedSets'), where('userId', '==', user.uid));
        const gradingsQuery = query(collection(db, 'gradingResults'), where('userId', '==', user.uid));

        const [setsSnap, gradingsSnap] = await Promise.all([
          getDocs(setsQuery),
          getDocs(gradingsQuery),
        ]);

        setStats({
          sets: setsSnap.size,
          gradings: gradingsSnap.size,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  const cards = [
    { title: '기출문제 분석 및 생성', path: '/generator', icon: FileText, count: null, color: 'bg-blue-500' },
    { title: '워크북 제작', path: '/workbook', icon: BookOpen, count: stats.sets, color: 'bg-green-500' },
    { title: 'AI 채점 및 피드백', path: '/grader', icon: CheckSquare, count: stats.gradings, color: 'bg-purple-500' },
    { title: '학습 챗봇', path: '/chat', icon: MessageSquare, count: null, color: 'bg-orange-500' },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">환영합니다, {user?.displayName?.split(' ')[0]}님!</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.path}
              className="block p-6 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
            >
              <div className={`w-12 h-12 rounded-lg ${card.color} flex items-center justify-center mb-4`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-lg font-semibold text-gray-800 mb-2">{card.title}</h2>
              {card.count !== null && !loading && (
                <p className="text-sm text-gray-500">{card.count}개 항목 저장됨</p>
              )}
              {loading && card.count !== null && (
                <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default Home;
