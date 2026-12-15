import { createRouter, createWebHistory } from 'vue-router';
import HomeView from '../views/HomeView.vue';
import DepartmentDocsView from '../views/DepartmentDocsView.vue';
import DocEditorView from '../views/DocEditorView.vue';

const routes = [
  {
    path: '/',
    name: 'Home',
    component: HomeView
  },
  {
    path: '/department/:deptId',
    name: 'DepartmentDocs',
    component: DepartmentDocsView
  },
  {
    path: '/editor/:docId',
    name: 'DocEditor',
    component: DocEditorView
  },
  {
    path: '/civil/editor/:docId',
    redirect: to => `/editor/${to.params.docId}`
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  }
});

export default router;
