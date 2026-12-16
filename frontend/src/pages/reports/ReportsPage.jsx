import { Tabs } from '@heroui/react'
import { ArrowLeftRight, Building2, HandCoins, Users } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/ui'
import MoneyReport from './MoneyReport'
import PeopleReport from './PeopleReport'
import PropertiesReport from './PropertiesReport'
import SalesReport from './SalesReport'

// A report prints across the page: its tables have many money columns. Only applies while
// this page is open.
const PRINT_PAGE = '@page { size: A4 landscape; margin: 12mm; }'

const REPORTS = [
  { id: 'properties', label: 'Properties', icon: Building2, Report: PropertiesReport },
  { id: 'people', label: 'People', icon: Users, Report: PeopleReport },
  { id: 'sales', label: 'Sales', icon: HandCoins, Report: SalesReport },
  { id: 'money', label: 'Money in & out', icon: ArrowLeftRight, Report: MoneyReport },
]

export default function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const report = REPORTS.some((r) => r.id === searchParams.get('report')) ? searchParams.get('report') : 'properties'

  return (
    <>
      <style>{PRINT_PAGE}</style>
      <div className="print:hidden">
        <PageHeader
          title="Reports"
          description="Money in each property, with each person, from each sale, and every rupee in and out. Print a report or download it for Excel."
        />
      </div>

      {/* Only the chosen report loads its data: the others are not on the page. */}
      <Tabs
        selectedKey={report}
        onSelectionChange={(key) => setSearchParams(key === 'properties' ? {} : { report: key }, { replace: true })}
        className="gap-0"
      >
        <Tabs.ListContainer className="mb-5 print:hidden">
          {/* Two by two on a phone, one row from a tablet on. */}
          <Tabs.List aria-label="Which report" className="grid w-full grid-cols-2 page-md:flex page-md:w-max">
            {REPORTS.map(({ id, label, icon: Icon }) => (
              <Tabs.Tab key={id} id={id} className="h-auto min-h-10 gap-2 px-2 py-1 leading-snug page-md:whitespace-nowrap">
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {label}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>

        {REPORTS.map(({ id, Report }) => (
          <Tabs.Panel key={id} id={id} className="mt-0 p-0">
            <Report />
          </Tabs.Panel>
        ))}
      </Tabs>
    </>
  )
}
