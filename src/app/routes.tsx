import type { RouteObject } from 'react-router'

import { DocsIndexPage } from '@/pages/DocsIndexPage'
import { DocsPage } from '@/pages/DocsPage'
import { DownloadPage } from '@/pages/DownloadPage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { NotePage } from '@/pages/NotePage'
import { NotesIndexPage } from '@/pages/NotesIndexPage'
import { TagPage } from '@/pages/TagPage'
import { RootLayout } from './RootLayout'

// The single declaration of the site's routes. `main.tsx` feeds this array to
// createBrowserRouter and the prerender script feeds the very same array to a
// static handler, so the two can never drift apart.
//
// Paths carry no language: it lives in LangProvider, above the router. A
// prefixed address is split before the router ever sees it (`main.tsx` in the
// browser, the prerender passes the bare path), so `/ru/...` needs no route.

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'download', element: <DownloadPage /> },
      { path: 'docs', element: <DocsIndexPage /> },
      { path: 'docs/*', element: <DocsPage /> },
      { path: 'notes', element: <NotesIndexPage /> },
      { path: 'notes/:slug', element: <NotePage /> },
      { path: 'tags/:tag', element: <TagPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
