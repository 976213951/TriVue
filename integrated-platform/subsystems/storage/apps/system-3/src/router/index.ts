import { createRouter, createWebHistory, type LocationQuery } from 'vue-router'

const { pathname, search, hash } = window.location
const usesPortalAlias = /^\/ScalaFusion(?:\/|$)/.test(pathname)
const usesRootEntry = !usesPortalAlias && document.querySelector('meta[name="scalafusion-root-entry"][content="/"]') !== null
const base = usesPortalAlias ? '/ScalaFusion' : usesRootEntry ? '/' : import.meta.env.BASE_URL
const usesShortEntry = usesPortalAlias || usesRootEntry
const benchmarkPath = usesShortEntry ? '/' : '/benchmark'

if (usesRootEntry && /^\/system-3(?:\/|$)/.test(pathname)) {
  const path = pathname.slice('/system-3'.length).replace(/^\/benchmark\/?$/, '/') || '/'
  window.history.replaceState(window.history.state, '', path + search + hash)
}

function isComparisonJob(query: LocationQuery) {
  return typeof query.job === 'string' && query.job.startsWith('compare-')
}

function redirectToBenchmark({ query, hash }: { query: LocationQuery; hash: string }) {
  return {
    path: isComparisonJob(query) ? '/diagnostics/compaction' : benchmarkPath,
    query,
    hash,
  }
}

const router = createRouter({
  history: createWebHistory(base),
  routes: [
    ...(usesShortEntry ? [] : [{ path: '/', redirect: redirectToBenchmark }]),
    {
      path: '/comparison',
      redirect: redirectToBenchmark,
    },
    {
      path: benchmarkPath,
      name: 'storage-benchmark',
      alias: usesShortEntry ? '/benchmark' : [],
      beforeEnter: (to) => {
        if (usesShortEntry && isComparisonJob(to.query)) return redirectToBenchmark(to)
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
