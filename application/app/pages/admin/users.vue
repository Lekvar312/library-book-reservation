<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { UserRole } from '#shared/utils/roles'
import type { UserUpdate } from '#shared/utils/user-schemas'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Користувачі' })

const { $api } = useNuxtApp()
const toast = useToast()
const { user: currentUser } = useUserSession()

const SEARCH_DEBOUNCE_MS = 300
const FIRST_PAGE = 1
const LOAD_ERROR_FALLBACK = 'Спробуйте оновити сторінку'
const UPDATE_ERROR_FALLBACK = 'Не вдалося зберегти зміни. Спробуйте ще раз'
/** Значення фільтра «без обмеження за роллю» (порожній рядок Select не приймає) */
const ALL_ROLES = 'all'

const ROLE_OPTIONS = USER_ROLES.map(value => ({ value, label: ROLE_LABELS[value] }))
const ROLE_FILTER_OPTIONS = [{ value: ALL_ROLES, label: 'Усі ролі' }, ...ROLE_OPTIONS]

const DATE_FORMAT = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium' })

const search = ref('')
const debouncedSearch = useDebounced(search, SEARCH_DEBOUNCE_MS)
const roleFilter = ref<UserRole | typeof ALL_ROLES>(ALL_ROLES)
const roleQuery = computed(() => (roleFilter.value === ALL_ROLES ? undefined : roleFilter.value))
const page = ref(FIRST_PAGE)

// Новий пошук чи фільтр — з першої сторінки
watch([debouncedSearch, roleFilter], () => {
  page.value = FIRST_PAGE
})

const { data, error, status, refresh } = await useApi(API_ROUTES.ADMIN_USERS, {
  query: { page, pageSize: DEFAULT_PAGE_SIZE, q: debouncedSearch, role: roleQuery },
})

type AdminUser = NonNullable<typeof data.value>['items'][number]

const columns: TableColumn<AdminUser>[] = [
  { accessorKey: 'name', header: 'Користувач' },
  { accessorKey: 'role', header: 'Роль' },
  { accessorKey: 'isBlocked', header: 'Стан' },
  { accessorKey: 'createdAt', header: 'Зареєстровано' },
  { id: 'actions', header: () => h('span', { class: 'sr-only' }, 'Дії') },
]

const isFiltered = computed(() => Boolean(debouncedSearch.value) || roleQuery.value !== undefined)
const emptyText = computed(() => (isFiltered.value ? 'Нікого не знайдено' : 'Користувачів ще немає'))

/** Свій обліковий запис змінювати не можна (сервер теж це забороняє) */
function isSelf(user: AdminUser): boolean {
  return user.id === currentUser.value?.id
}

const updatingUserId = ref<number | null>(null)

async function updateUser(user: AdminUser, changes: UserUpdate, successTitle: string) {
  updatingUserId.value = user.id
  try {
    await $api(adminUserRoute(user.id), { method: 'PATCH', body: changes })
    toast.add({ title: successTitle, description: user.name, color: 'success', icon: 'i-lucide-check' })
  }
  catch (updateError) {
    toast.add({
      title: 'Не вдалося зберегти зміни',
      description: getApiErrorMessage(updateError, UPDATE_ERROR_FALLBACK),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  }
  finally {
    updatingUserId.value = null
  }
  await refresh()
}

// Дії, що потребують підтвердження: зміна ролі та блокування
interface PendingAction {
  user: AdminUser
  changes: UserUpdate
  title: string
  description: string
  confirmLabel: string
  successTitle: string
  destructive: boolean
}

const pendingAction = ref<PendingAction | null>(null)
const isConfirming = computed(() => pendingAction.value !== null && updatingUserId.value === pendingAction.value.user.id)

const isConfirmOpen = computed({
  get: () => pendingAction.value !== null,
  set: (value) => {
    if (!value && !isConfirming.value) pendingAction.value = null
  },
})

function requestRoleChange(user: AdminUser, role: UserRole) {
  if (role === user.role) return
  pendingAction.value = {
    user,
    changes: { role },
    title: 'Змінити роль?',
    description: role === ROLE.ADMIN
      ? `${user.name} отримає повний доступ до адмін-панелі, зокрема до керування користувачами.`
      : `${user.name}: «${ROLE_LABELS[user.role]}» → «${ROLE_LABELS[role]}».`,
    confirmLabel: 'Змінити роль',
    successTitle: `Роль змінено на «${ROLE_LABELS[role]}»`,
    destructive: false,
  }
}

function requestBlock(user: AdminUser) {
  pendingAction.value = {
    user,
    changes: { isBlocked: true },
    title: 'Заблокувати користувача?',
    description: `${user.name} не зможе входити в систему й резервувати книги, поточна сесія завершиться. Розблокувати можна будь-коли.`,
    confirmLabel: 'Заблокувати',
    successTitle: 'Користувача заблоковано',
    destructive: true,
  }
}

function unblock(user: AdminUser) {
  return updateUser(user, { isBlocked: false }, 'Користувача розблоковано')
}

async function confirmAction() {
  const action = pendingAction.value
  if (!action) return
  await updateUser(action.user, action.changes, action.successTitle)
  pendingAction.value = null
}
</script>

<template>
  <UDashboardPanel id="admin-users">
    <template #header>
      <UDashboardNavbar title="Користувачі" />

      <UDashboardToolbar>
        <div class="flex w-full flex-wrap gap-2">
          <UInput
            v-model="search"
            icon="i-lucide-search"
            type="search"
            placeholder="Пошук за ім’ям або email"
            aria-label="Пошук користувачів за ім’ям або email"
            class="w-full max-w-sm"
          />
          <USelect
            v-model="roleFilter"
            :items="ROLE_FILTER_OPTIONS"
            aria-label="Фільтр за роллю"
            class="w-44"
          />
        </div>
      </UDashboardToolbar>
    </template>

    <template #body>
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Не вдалося завантажити користувачів"
        :description="getApiErrorMessage(error, LOAD_ERROR_FALLBACK)"
      />

      <template v-else>
        <UTable
          :data="data?.items ?? []"
          :columns="columns"
          :loading="status === 'pending'"
          :empty="emptyText"
          caption="Користувачі системи"
          :ui="{ caption: 'sr-only' }"
        >
          <template #name-cell="{ row }">
            <div class="min-w-48">
              <p class="flex items-center gap-2 font-medium text-highlighted">
                {{ row.original.name }}
                <UBadge
                  v-if="isSelf(row.original)"
                  color="neutral"
                  variant="outline"
                  size="sm"
                >
                  Ви
                </UBadge>
              </p>
              <p class="text-muted">
                {{ row.original.email }}
              </p>
            </div>
          </template>
          <template #role-cell="{ row }">
            <USelect
              :model-value="row.original.role"
              :items="ROLE_OPTIONS"
              :disabled="isSelf(row.original) || updatingUserId === row.original.id"
              :aria-label="`Роль користувача ${row.original.name}`"
              class="w-40"
              @update:model-value="requestRoleChange(row.original, $event)"
            />
          </template>
          <template #isBlocked-cell="{ row }">
            <UBadge
              :color="row.original.isBlocked ? 'error' : 'success'"
              variant="subtle"
            >
              {{ row.original.isBlocked ? 'Заблоковано' : 'Активний' }}
            </UBadge>
          </template>
          <template #createdAt-cell="{ row }">
            {{ DATE_FORMAT.format(new Date(row.original.createdAt)) }}
          </template>
          <template #actions-cell="{ row }">
            <div
              v-if="!isSelf(row.original)"
              class="flex justify-end"
            >
              <UButton
                v-if="row.original.isBlocked"
                icon="i-lucide-lock-open"
                color="neutral"
                variant="outline"
                size="sm"
                :loading="updatingUserId === row.original.id"
                @click="unblock(row.original)"
              >
                Розблокувати
              </UButton>
              <UButton
                v-else
                icon="i-lucide-lock"
                color="error"
                variant="ghost"
                size="sm"
                :disabled="updatingUserId === row.original.id"
                @click="requestBlock(row.original)"
              >
                Заблокувати
              </UButton>
            </div>
          </template>
        </UTable>

        <div
          v-if="data && data.total > data.pageSize"
          class="flex justify-center border-t border-default pt-4"
        >
          <UPagination
            v-model:page="page"
            :total="data.total"
            :items-per-page="data.pageSize"
          />
        </div>
      </template>

      <UModal
        v-model:open="isConfirmOpen"
        :title="pendingAction?.title"
        :dismissible="!isConfirming"
      >
        <template #body>
          <p>{{ pendingAction?.description }}</p>
        </template>
        <template #footer>
          <div class="flex w-full justify-end gap-2">
            <UButton
              color="neutral"
              variant="ghost"
              :disabled="isConfirming"
              @click="isConfirmOpen = false"
            >
              Скасувати
            </UButton>
            <UButton
              :color="pendingAction?.destructive ? 'error' : 'primary'"
              :loading="isConfirming"
              @click="confirmAction"
            >
              {{ pendingAction?.confirmLabel }}
            </UButton>
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
