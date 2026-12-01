import { createRouter, createWebHistory, type LocationQuery } from 'vue-router'

const usesPortalAlias = /^\/ScalaFusion(?:\/|$)/.test(window.location.pathname)
const base = usesPortalAlias ? '/ScalaFusion' : import.meta.env.BASE_URL

function isComparisonJob(query: LocationQuery) {
  return typeof query.job === 'string' && query.job.startsWith('compare-')
}

function redirectToBenchmark({ query, hash }: { query: LocationQuery; hash: string }) {
  const benchmark = usesPortalAlias ? '/' : '/benchmark'
  return {
    path: isComparisonJob(query) ? '/diagnostics/compaction' : benchmark,
    query,
    hash,
  }
}

const router = createRouter({
  history: createWebHistory(base),
  routes: [
    ...(usesPortalAlias ? [] : [{ path: '/', redirect: redirectToBenchmark }]),
    {
      path: '/comparison',
      redirect: redirectToBenchmark,
    },
    {
      path: '/benchmark',
      alias: usesPortalAlias ? '/' : [],
      beforeEnter: (to) => {
        if (usesPortalAlias && isComparisonJob(to.query)) return redirectToBenchmark(to)
      },
      component: () => import('../views/FullStackView.vue'),
    },
    {
      path: '/diagnostics/compaction',
      component: () => import('../views/ComparisonView.vue'),
    },
    {
      path: '/diagnostics/engines',
      component: () => import('../views/BenchmarkView.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: (to) => ({ path: '/comparison', query: to.query, hash: to.hash }),
    },
  ],
})

export default router
