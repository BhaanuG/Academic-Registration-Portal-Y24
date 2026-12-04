import PortalMount from '../PortalMount'

// The page is the same for everyone (data comes from the API), so it is served ready-made from the nearest location.
export const dynamic = 'force-static'
export const generateStaticParams = () => [{ slug: ['3-2', 'GBS.php'] }]

export default function PortalRoutePage() {
  return <PortalMount />
}
