import { Navigate, type RouteObject } from 'react-router'

import { DEFAULT_LANG } from '@/i18n'
import { localePath } from '@/lib/paths'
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
// A bare path with no language prefix is redirected by nginx in production;
// the `/` entry below is only the client-side safety net for dev and for a
// hard navigation that somehow skips the server rule.

export const routes: RouteObject[] = [
  { path: '/', element: <Navigate to={localePath(DEFAULT_LANG)} replace /> },
  {
    path: '/:lang',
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
  { path: '*', element: <Navigate to={localePath(DEFAULT_LANG)} replace /> },
]
