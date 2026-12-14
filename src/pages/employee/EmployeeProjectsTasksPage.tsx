import React from 'react';
import { Tabs } from 'antd';
import { TaskManagementPage } from '../hr/TaskManagementPage';
import { EmployeePortalPage } from './EmployeePortalPage';

export const EmployeeProjectsTasksPage: React.FC = () => {
  return (
    <div style={{ padding: 16 }}>
      <Tabs
        type="card"
        defaultActiveKey="tasks"
        items={[
          {
            key: 'tasks',
            label: 'My Tasks & Activities',
            children: <TaskManagementPage />,
          },
          {
            key: 'projects',
            label: 'My Projects',
            children: <EmployeePortalPage section="projects" />,
          },
        ]}
      />
    </div>
  );
};

export default EmployeeProjectsTasksPage;
