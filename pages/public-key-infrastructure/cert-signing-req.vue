<template>
  <div>
    <h3 class="text-2xl font-bold mb-4">Certificate Signing Request</h3>
    <div class="bg-white shadow-md rounded-lg p-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <form class="space-y-4" @submit.prevent="generate">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Key Source</label>
              <select
                v-model="keySource"
                :disabled="generating"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="generate">Generate new key pair</option>
                <option value="saved">Use a saved key pair</option>
              </select>
            </div>
            <div v-if="keySource === 'saved'">
              <label class="block text-sm font-medium text-gray-700 mb-2">Saved Key Pair</label>
              <select
                v-model="selectedKeyId"
                :disabled="generating || !savedKeyPairs.length"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="" disabled>
                  {{ savedKeyPairs.length ? 'Select a saved key pair' : 'No saved key pairs (log in and save one first)' }}
                </option>
                <option v-for="kp in savedKeyPairs" :key="kp.id" :value="kp.id">{{ kp.name }}</option>
              </select>
            </div>
            <div v-if="keySource === 'saved'">
              <label class="block text-sm font-medium text-gray-700 mb-2">Key Pair Password</label>
              <input
                v-model="savedKeyPassword"
                type="password"
                autocomplete="off"
                :disabled="generating"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Key Size</label>
              <select
                :value="keySize"
                :disabled="generating || keySource === 'saved'"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                @input="handleKeySizeChange"
              >
                <option v-for="size in keySizes" :key="size" :value="size">{{ size }}</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Common Name</label>
              <input
                v-model="dn.commonName"
                :disabled="generating"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Organization</label>
              <input
                v-model="dn.organizationName"
                :disabled="generating"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Department</label>
              <input
                v-model="dn.organizationalUnitName"
                :disabled="generating"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">City</label>
              <input
                v-model="dn.localityName"
                :disabled="generating"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">State / Province</label>
              <input
                v-model="dn.stateOrProvinceName"
                :disabled="generating"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Country</label>
              <select
                v-model="dn.countryName"
                :disabled="generating"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option v-for="(name, code) in countries" :key="code" :value="code">{{ name }}</option>
              </select>
            </div>
            <p v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</p>
            <div>
              <button
                type="submit"
                :disabled="generating"
                class="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-3 px-4 rounded-lg text-lg transition-colors"
              >
                {{ generating ? 'Generating...' : 'Generate CSR' }}
              </button>
            </div>
          </form>
        </div>
        <div class="font-mono space-y-4">
          <div>
            <textarea
              placeholder="CSR PEM Output"
              :rows="15"
              readonly
              :value="csrPem"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-50"
            />
          </div>
          <div>
            <key-pair-tab :key-pair="keyPair" @save="saveKeyPair"/>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { pki } from 'node-forge'
import KeyPairTab from '~/components/KeyPairTab.vue'
import { useCsrStore } from '~/stores/csr'
import { useRsagenStore } from '~/stores/rsagen'
import { useCountryStore } from '~/stores/country'
import { useAuthStore } from '~/stores/auth'
import type { DistinguishedName } from '~/types'


const csrStore = useCsrStore()
const rsagenStore = useRsagenStore()
const countryStore = useCountryStore()
const authStore = useAuthStore()

const dn = ref<DistinguishedName>({
  commonName: null,
  organizationName: null,
  organizationalUnitName: null,
  localityName: null,
  stateOrProvinceName: null,
  countryName: 'ID'
})

const generating = ref<boolean>(false)
const keySource = ref<'generate' | 'saved'>('generate')
const selectedKeyId = ref<string>('')
const savedKeyPassword = ref<string>('')
const errorMessage = ref<string | null>(null)

const subjectDn = computed(() => csrStore.dn)
const csrPem = computed(() => csrStore.pem)
const keySize = computed(() => rsagenStore.keySize)
const keySizes = computed(() => rsagenStore.keySizes)
const countries = computed(() => countryStore.countries)
const keyPair = computed(() => rsagenStore.keyPair)
const savedKeyPairs = computed(() => rsagenStore.keyPairs.map((kp) => {
  const data = kp.data as { name?: string, storageDownloadUrl?: string }
  return { id: kp.id, name: data.name ?? kp.id, storageDownloadUrl: data.storageDownloadUrl }
}))

const handleKeySizeChange = (event: Event): void => {
  const target = event.target as HTMLSelectElement
  rsagenStore.setKeySize(Number(target.value))
}

const loadSavedKeyPair = async (): Promise<{ publicKey: pki.PublicKey, privateKey: pki.PrivateKey } | null> => {
  const selected = savedKeyPairs.value.find(kp => kp.id === selectedKeyId.value)
  if (!selected) {
    errorMessage.value = 'Select a saved key pair.'
    return null
  }
  if (!selected.storageDownloadUrl) {
    errorMessage.value = 'The saved key pair has no download URL.'
    return null
  }
  if (!savedKeyPassword.value) {
    errorMessage.value = 'Enter the password for the saved key pair.'
    return null
  }
  const response = await fetch(selected.storageDownloadUrl)
  if (!response.ok) {
    errorMessage.value = `Could not download the saved key pair (${response.status}).`
    return null
  }
  const encryptedPem = await response.text()
  let privateKey: pki.rsa.PrivateKey | null = null
  try {
    privateKey = pki.decryptRsaPrivateKey(encryptedPem, savedKeyPassword.value)
  } catch {
    privateKey = null
  }
  if (!privateKey) {
    errorMessage.value = 'Could not decrypt the saved key pair (wrong password?).'
    return null
  }
  const publicKey = pki.rsa.setPublicKey(privateKey.n, privateKey.e)
  return {
    publicKey: publicKey as unknown as pki.PublicKey,
    privateKey: privateKey as unknown as pki.PrivateKey
  }
}

const generate = async (): Promise<void> => {
  errorMessage.value = null
  if (keySource.value === 'saved' && !selectedKeyId.value) {
    errorMessage.value = 'Select a saved key pair.'
    return
  }
  generating.value = true
  try {
    // Convert dn to the format expected by the store
    const dnForStore: Record<string, string> = {}
    Object.entries(dn.value).forEach(([key, value]) => {
      if (value !== null) {
        dnForStore[key] = value
      }
    })
    let keyPairForCsr: { publicKey: pki.PublicKey, privateKey: pki.PrivateKey } | undefined
    if (keySource.value === 'saved') {
      const saved = await loadSavedKeyPair()
      if (!saved) {
        return
      }
      keyPairForCsr = saved
    }
    await csrStore.generate({ dn: dnForStore, keySize: keySize.value, keyPair: keyPairForCsr })
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Could not generate the CSR.'
  } finally {
    generating.value = false
  }
}

const saveKeyPair = async (name: string, password: string, privateKeyPem: string): Promise<void> => {
  errorMessage.value = null
  try {
    await rsagenStore.save({ name, password, key: privateKeyPem })
    if (!selectedKeyId.value && savedKeyPairs.value.length) {
      selectedKeyId.value = savedKeyPairs.value[0]!.id
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Could not save the key pair.'
  }
}

onMounted(async () => {
  if (subjectDn.value) {
    // Map the store DN to our component DN structure
    dn.value = {
      commonName: subjectDn.value.commonName || null,
      organizationName: subjectDn.value.organizationName || null,
      organizationalUnitName: subjectDn.value.organizationalUnitName || null,
      localityName: subjectDn.value.localityName || null,
      stateOrProvinceName: subjectDn.value.stateOrProvinceName || null,
      countryName: subjectDn.value.countryName || 'ID'
    }
  }
  try {
    const user = await authStore.isLoggedIn()
    if (user) {
      await rsagenStore.fetch()
      if (!selectedKeyId.value && savedKeyPairs.value.length) {
        selectedKeyId.value = savedKeyPairs.value[0]!.id
      }
    }
  } catch {
    // Auth unavailable: the saved-key option stays empty, new key generation still works.
  }
})
</script>
