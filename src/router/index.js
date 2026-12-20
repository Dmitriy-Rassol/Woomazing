import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'

const router = createRouter({
  history: (import.meta.env.VITE_PAGES ? createWebHashHistory : createWebHistory)(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/Views/HomeView.vue')
    },
    {
      path: '/about',
      name: 'О бренде',
      component: () => import('@/Views/AboutView.vue')
    },
    {
      path: '/shop',
      redirect: '/shop/category',
      name: 'Каталог',
      component: () => import('@/Views/ShopView.vue'),
      children: [
        {
          path: 'category',
          name: 'Магазин',
          component: () => import('@/views/CategoryAllView.vue')
        },
        {
          path: 'category/:type',
          name: 'Категории',
          component: () => import('@/views/CategoryView.vue')
        }
      ]
    },
    {
      path: '/contacts',
      name: 'Контакты',
      component: () => import('@/Views/ContactsView.vue')
    },
    {
      path: '/product/:type/:id',
      name: 'Товар',
      component: () => import('@/views/ProductView.vue')
    },
    {
      path: '/cart',
      name: 'Корзина',
      component: () => import('@/Views/CartView.vue')
    },
    {
      path: '/order',
      name: 'Оформить заказ',
      component: () => import('@/views/OrderView.vue')
    },
    {
      path: '/received',
      name: 'Заказ оформлен',
      component: () => import('@/views/ReceivedView.vue')
    },
    ...(import.meta.env.VITE_PAGES ? [] : [{
      path: '/admin',
      name: 'Админ',
      component: () => import('@/views/AdminView.vue')
    }]),
    {
      path: '/:pathMatch(.*)*',
      name: '404',
      component: () => import('@/views/NotFoundView.vue')
    }
  ],
  scrollBehavior() {
    return { top: 0, behavior: 'smooth' }
  }
})

router.beforeEach((to, from, next) => {
  document.title = to.name == 'home' ? 'Womazing' : `${to.name}` 
  next()
})

export default router
