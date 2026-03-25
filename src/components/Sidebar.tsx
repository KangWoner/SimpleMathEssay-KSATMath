import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FileText, CheckSquare, MessageSquare, LogOut, Home, BookOpen } from 'lucide-react';
import { useAuth } from './AuthContext';

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { user, logOut } = useAuth();

  const navItems = [
    { path: '/', label: '대시보드', icon: Home },
    { path: '/generator', label: '기출문제 분석 및 생성', icon: FileText },
    { path: '/workbook', label: '워크북 제작', icon: BookOpen },
    { path: '/grader', label: 'AI 채점 및 피드백', icon: CheckSquare },
    { path: '/chat', label: '학습 챗봇', icon: MessageSquare },
  ];

  return (
    <div className="flex flex-col w-64 h-screen bg-white border-r border-gray-200">
      <div className="flex items-center justify-center h-16 border-b border-gray-200 px-4 text-center">
        <h1 className="text-base font-bold text-gray-800 leading-tight">약술형 논술과<br/>수능을 한번에</h1>
      </div>
      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-blue-700' : 'text-gray-400'}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center mb-4">
          <img
            src={user?.photoURL || 'https://picsum.photos/seed/user/40/40'}
            alt="User avatar"
            className="w-10 h-10 rounded-full"
            referrerPolicy="no-referrer"
          />
          <div className="ml-3">
            <p className="text-sm font-medium text-gray-700 truncate">{user?.displayName}</p>
            <p className="text-xs text-gray-500 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={logOut}
          className="flex items-center w-full px-4 py-2 text-sm font-medium text-gray-600 rounded-lg hover:bg-gray-50 hover:text-gray-900 transition-colors"
        >
          <LogOut className="w-5 h-5 mr-3 text-gray-400" />
          로그아웃
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
