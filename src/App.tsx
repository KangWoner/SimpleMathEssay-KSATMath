/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './components/AuthContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Generator from './pages/Generator';
import Workbook from './pages/Workbook';
import Grader from './pages/Grader';
import Chatbot from './pages/Chatbot';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="generator" element={<Generator />} />
            <Route path="workbook" element={<Workbook />} />
            <Route path="grader" element={<Grader />} />
            <Route path="chat" element={<Chatbot />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}
