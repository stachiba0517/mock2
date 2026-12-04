import React, { useEffect, useRef, useState } from 'react';
import './App.css';
import Menu, { menuItems } from './Menu';
import { Project, Task } from './types/Project';
import { loadTemplateData } from './data/templateData';
import { trackEvent, trackPage } from './analytics';
import { Route, parseRoute, go, menuOf, titleOf } from './route';
import Home from './pages/Home';
import ProjectList from './pages/ProjectList';
import ProjectDetail from './pages/ProjectDetail';
import ProjectForm from './pages/ProjectForm';
import Gantt from './pages/Gantt';
import EVM from './pages/EVM';
import Reports from './pages/Reports';

// データはブラウザ（localStorage）に保存する
const KEY_PROJECTS = 'progress-management-v2-projects';
const KEY_TASKS = 'progress-management-v2-tasks';
const DATE_KEYS = ['startDate', 'endDate', 'createdAt', 'updatedAt'];

const reviveDates = <T,>(rows: Record<string, unknown>[]): T[] =>
  rows.map(r => {
    const copy: Record<string, unknown> = { ...r };
    DATE_KEYS.forEach(k => { copy[k] = new Date(r[k] as string); });
    return copy as T;
  });

const loadSaved = () => {
  try {
    const p = localStorage.getItem(KEY_PROJECTS);
    const t = localStorage.getItem(KEY_TASKS);
    if (p && t) return { projects: reviveDates<Project>(JSON.parse(p)), tasks: reviveDates<Task>(JSON.parse(t)) };
  } catch {
    // 壊れていたら初期データを使う
  }
  return loadTemplateData();
};

// これより狭い画面では、左のメニューを閉じておき、開いたときは本文の上に重ねる
const WIDE = 1200;
const isWide = () => window.innerWidth >= WIDE;

const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}`;

function App() {
  const [data] = useState(loadSaved);
  const [projects, setProjects] = useState<Project[]>(data.projects);
  const [tasks, setTasks] = useState<Task[]>(data.tasks);
  const [route, setRoute] = useState<Route>(parseRoute);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(isWide);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseRoute();
      setRoute(prev => {
        // タスクの入力欄を開閉しただけならスクロールは戻さない
        const samePage = 'projectId' in prev && 'projectId' in next && prev.view === next.view && prev.projectId === next.projectId;
        if (!samePage) mainRef.current?.scrollTo(0, 0);
        if (!isWide()) setIsMenuOpen(false);
        return next;
      });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => { localStorage.setItem(KEY_PROJECTS, JSON.stringify(projects)); }, [projects]);
  useEffect(() => { localStorage.setItem(KEY_TASKS, JSON.stringify(tasks)); }, [tasks]);

  const title = titleOf(route);
  const pageKey = route.view + ('taskId' in route && route.taskId ? '/task' : '');
  useEffect(() => { trackPage(pageKey, title); }, [pageKey, title]);

  const saveProject = (input: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>, id?: string) => {
    const now = new Date();
    if (id) {
      setProjects(prev => prev.map(p => (p.id === id ? { ...p, ...input, updatedAt: now } : p)));
      trackEvent('register', { form: 'project_edit' });
      go(`/projects/${id}`);
    } else {
      const project: Project = { ...input, id: newId('project'), createdAt: now, updatedAt: now };
      setProjects(prev => [...prev, project]);
      trackEvent('register', { form: 'project_new' });
      go(`/projects/${project.id}`);
    }
  };

  const deleteProject = (id: string) => {
    if (!window.confirm('この案件とタスクを削除しますか？')) return;
    setProjects(prev => prev.filter(p => p.id !== id));
    setTasks(prev => prev.filter(t => t.projectId !== id));
    go('/projects');
  };

  const saveTask = (task: Task) => {
    setTasks(prev => (prev.some(t => t.id === task.id) ? prev.map(t => (t.id === task.id ? task : t)) : [...prev, task]));
    trackEvent('register', { form: 'task' });
  };

  const deleteTask = (id: string) => {
    if (!window.confirm('このタスクを削除しますか？')) return;
    setTasks(prev => prev
      .filter(t => t.id !== id)
      .map(t => (t.dependencies?.includes(id) ? { ...t, dependencies: t.dependencies.filter(d => d !== id) } : t)));
  };

  const resetData = () => {
    if (!window.confirm('入力した内容を消して、初期データに戻しますか？')) return;
    const fresh = loadTemplateData();
    setProjects(fresh.projects);
    setTasks(fresh.tasks);
    go('/');
  };

  const projectOf = (id: string) => projects.find(p => p.id === id);

  const renderPage = () => {
    switch (route.view) {
      case 'home':
        return <Home projects={projects} tasks={tasks} />;
      case 'projects':
        return <ProjectList projects={projects} tasks={tasks} onDelete={deleteProject} />;
      case 'project-new':
        return <ProjectForm onSave={input => saveProject(input)} />;
      case 'project-edit': {
        const project = projectOf(route.projectId);
        return project ? <ProjectForm project={project} onSave={input => saveProject(input, project.id)} /> : <NotFound />;
      }
      case 'project': {
        const project = projectOf(route.projectId);
        return project ? (
          <ProjectDetail
            project={project}
            tasks={tasks}
            openTaskId={route.taskId}
            onDeleteProject={() => deleteProject(project.id)}
            onSaveTask={saveTask}
            onDeleteTask={deleteTask}
            newTaskId={() => newId('task')}
          />
        ) : <NotFound />;
      }
      case 'gantt':
        return <Gantt projects={projects} tasks={tasks} />;
      case 'evm':
        return <EVM projects={projects} tasks={tasks} />;
      case 'reports':
        return <Reports projects={projects} tasks={tasks} />;
    }
  };

  return (
    <div className={`app ${isMenuOpen ? 'menu-open' : 'menu-closed'}`}>
      <header className="header">
        <button className="menu-toggle" onClick={() => setIsMenuOpen(v => !v)} aria-label="メニュー" aria-expanded={isMenuOpen}>☰</button>
        <h1 className="brand"><span className="brand-mark">進</span>進捗管理</h1>
        <div className="user-menu-container">
          <button className="user-button" onClick={() => setIsUserMenuOpen(v => !v)}>
            <span className="avatar">橘</span><span className="user-name">橘真弥 ▾</span>
          </button>
          {isUserMenuOpen && (
            <div className="user-menu">
              <button>個人設定</button>
              <button>パスワード変更</button>
              <hr />
              <button onClick={() => { setIsUserMenuOpen(false); resetData(); }}>初期データに戻す</button>
              <hr />
              <button onClick={() => setIsUserMenuOpen(false)}>ログアウト</button>
            </div>
          )}
        </div>
      </header>

      <div className="body">
        <Menu
          active={menuOf(route)}
          projectId={'projectId' in route ? route.projectId : undefined}
          projects={projects}
          tasks={tasks}
          onSelect={id => go(id === 'home' ? '/' : `/${id}`)}
          onOpenProject={id => go(`/projects/${id}`)}
        />
        <main className="main" ref={mainRef}>
          {renderPage()}
        </main>
      </div>

      {/* スマホでは左のメニューの代わりに、下にタブを出す */}
      <nav className="tabbar">
        {menuItems.map(item => (
          <button key={item.id} className={menuOf(route) === item.id ? 'active' : ''} onClick={() => go(item.id === 'home' ? '/' : `/${item.id}`)}>
            {item.id === 'gantt' ? 'ガント' : item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function NotFound() {
  return (
    <div className="page">
      <h2>案件が見つかりません</h2>
      <button onClick={() => go('/projects')}>案件一覧へ</button>
    </div>
  );
}

export default App;
