import type { IconName } from '@/components/ui/Icon'

/** Public community and source addresses of the Bullet Hero complex, in the order the footer shows them. */
export const COMMUNITY_LINKS = [
  { id: 'discord', icon: 'discord', href: 'https://discord.gg/gkHQrp9NgS' },
  { id: 'youtube', icon: 'youtube', href: 'https://www.youtube.com/@bulletherogame' },
  { id: 'releases', icon: 'github', href: 'https://github.com/vertoker/bullet-hero-releases' },
  { id: 'sdk', icon: 'github', href: 'https://github.com/vertoker/bullet-hero-sdk' },
  { id: 'docs', icon: 'github', href: 'https://github.com/vertoker/bullet-hero-docs' },
] as const satisfies readonly { id: string; icon: IconName; href: string }[]

export type CommunityLinkId = (typeof COMMUNITY_LINKS)[number]['id']
