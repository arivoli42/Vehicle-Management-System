import {
  MdDirectionsCar,
  MdLocalGasStation,
  MdCategory,
  MdPeople,
  MdArrowForward,
  MdCreditCard,
  MdNotifications,
} from 'react-icons/md'

import { useNavigate } from 'react-router-dom'

// =====================================================
// MASTER DATA CARD CONFIGURATION
// =====================================================

const masterDataItems = [
  {
    id: 'vehicle-brand',
    title: 'Vehicle Brands',
    description:
      'Manage vehicle brands, logos and their associated vehicle types.',
    icon: MdDirectionsCar,
    path: '/master-data/vehicle-brand',
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    hoverBorder: 'hover:border-blue-300',
  },

  {
    id: 'fuel-type',
    title: 'Fuel Types',
    description:
      'Manage petrol, diesel, CNG, electric and future fuel types.',
    icon: MdLocalGasStation,
    path: '/master-data/fuel-type',
    iconBg: 'bg-orange-100',
    iconColor: 'text-orange-600',
    hoverBorder: 'hover:border-orange-300',
  },

  {
    id: 'vehicle-type',
    title: 'Vehicle Types',
    description:
      'Manage car, bike, truck, tractor and other vehicle categories.',
    icon: MdCategory,
    path: '/master-data/vehicle-type',
    iconBg: 'bg-purple-100',
    iconColor: 'text-purple-600',
    hoverBorder: 'hover:border-purple-300',
  },

  {
    id: 'company-cards',
    title: 'Company Cards',
    description:
      'Manage company credit and debit cards used for fleet payments.',
    icon: MdCreditCard,
    path: '/master-data/company-cards',
    iconBg: 'bg-indigo-100',
    iconColor: 'text-indigo-600',
    hoverBorder: 'hover:border-indigo-300',
  },

  {
    id: 'notifications',
    title: 'Notifications',
    description:
      'View full notification history. Navbar dismiss only hides items here they stay saved.',
    icon: MdNotifications,
    path: '/master-data/notifications',
    iconBg: 'bg-sky-100',
    iconColor: 'text-sky-600',
    hoverBorder: 'hover:border-sky-300',
  },

  {
    id: 'users',
    title: 'Users',
    description:
      'Manage system users, roles, phone numbers and account status.',
    icon: MdPeople,
    path: '/master-data/users',
    iconBg: 'bg-green-100',
    iconColor: 'text-green-600',
    hoverBorder: 'hover:border-green-300',
  },
]

// =====================================================
// MASTER DATA
// =====================================================

function MasterData() {
  const navigate = useNavigate()

  return (
    <div className="min-h-full bg-[#eef3f9] p-4 sm:p-6 lg:p-8">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="mb-7">

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <h1 className="text-2xl font-bold text-[#0d1830] sm:text-3xl">
              Master Data
            </h1>

            <p className="mt-1 text-sm text-slate-500 sm:text-base">
              Manage the common data used throughout the Fleet Management System.
            </p>

          </div>

        </div>

      </div>

      {/* =================================================
          INFORMATION BANNER
      ================================================= */}

      <div className="mb-7 rounded-2xl border border-blue-100 bg-blue-50 p-4">

        <div className="flex items-start gap-3">

          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <MdCategory size={21} />
          </div>

          <div>

            <h2 className="text-sm font-semibold text-blue-900">
              Centralized Master Data
            </h2>

            <p className="mt-1 text-sm leading-6 text-blue-700">
              Data maintained here can be used by other modules through
              dropdowns and selection fields. Adding a new fuel type,
              vehicle type or brand in the future will make it available
              across the system.
            </p>

          </div>

        </div>

      </div>

      {/* =================================================
          MASTER DATA CARDS
      ================================================= */}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        {masterDataItems.map((item) => {

          const Icon = item.icon

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.path)}
              className={`
                group
                relative
                overflow-hidden
                rounded-2xl
                border
                border-slate-200
                bg-white
                p-6
                text-left
                shadow-sm
                transition-all
                duration-300
                hover:-translate-y-1
                hover:shadow-xl
                ${item.hoverBorder}
              `}
            >

              {/* Decorative circle */}

              <div
                className={`
                  absolute
                  -right-8
                  -top-8
                  h-24
                  w-24
                  rounded-full
                  opacity-40
                  ${item.iconBg}
                  transition-transform
                  duration-500
                  group-hover:scale-150
                `}
              />

              {/* Icon */}

              <div
                className={`
                  relative
                  mb-5
                  flex
                  h-14
                  w-14
                  items-center
                  justify-center
                  rounded-2xl
                  ${item.iconBg}
                  ${item.iconColor}
                  transition-transform
                  duration-300
                  group-hover:scale-110
                `}
              >

                <Icon size={30} />

              </div>

              {/* Title */}

              <h2 className="relative text-lg font-bold text-[#0d1830]">
                {item.title}
              </h2>

              {/* Description */}

              <p className="relative mt-2 min-h-[72px] text-sm leading-6 text-slate-500">
                {item.description}
              </p>

              {/* Open button */}

              <div className="relative mt-5 flex items-center gap-2 text-sm font-semibold text-[#2167f3]">

                <span>
                  Manage Data
                </span>

                <MdArrowForward
                  size={20}
                  className="
                    transition-transform
                    duration-300
                    group-hover:translate-x-1
                  "
                />

              </div>

            </button>
          )

        })}

      </div>

      {/* =================================================
          FOOTER INFORMATION
      ================================================= */}

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <p className="text-sm font-semibold text-[#0d1830]">
              Why Master Data?
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
              Avoid hard-coded dropdown values and maintain common data
              from one centralized location.
            </p>

          </div>

          <div className="text-xs font-medium text-slate-400">
            Fleet Management System
          </div>

        </div>

      </div>

    </div>
  )
}

export default MasterData