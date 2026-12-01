import { SiteHeader } from './your-codes/components/site-header'
import YourCode from './your-codes'

const FeatureFlagAssignment = () => {
  return (
    <div className="space-y-5 bg-background text-foreground p-0 font-sans box-border">
      <SiteHeader />
      <YourCode />
    </div>
  )
}

export default FeatureFlagAssignment
