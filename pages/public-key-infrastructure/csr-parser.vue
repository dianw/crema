<template>
  <div>
    <h3 class="text-2xl font-bold mb-4">CSR Parser</h3>
    <div class="bg-white shadow-md rounded-lg p-6 space-y-6">
      <form @submit.prevent="parser.parse(pem)">
        <label for="csr-pem" class="block text-sm font-medium text-gray-700 mb-2">
          Certificate signing request (PEM)
        </label>
        <textarea
          id="csr-pem"
          v-model="pem"
          class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 font-mono text-xs"
          placeholder="-----BEGIN CERTIFICATE REQUEST-----&#10;...&#10;-----END CERTIFICATE REQUEST-----"
          rows="8"
          spellcheck="false"
          aria-describedby="csr-hint"
          :aria-invalid="!!parser.error"
          @input="parser.reset"
        />
        <p id="csr-hint" class="text-sm text-gray-600 mt-1">
          Paste one RSA request. Only the CSR is needed, never the private key.
        </p>
        <div class="mt-4 flex flex-wrap gap-3">
          <button
            type="submit"
            class="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-lg motion-safe:transition-colors"
            :disabled="!pem.trim()"
          >
            Parse CSR
          </button>
          <button
            type="button"
            class="border border-gray-300 hover:bg-gray-50 rounded-lg py-2 px-5 motion-safe:transition-colors"
            @click="clear"
          >
            Clear
          </button>
        </div>
      </form>

      <p v-if="parser.error" role="alert" class="text-red-600 text-sm">{{ parser.error }}</p>
      <div v-if="parser.info" class="space-y-5 break-words" aria-live="polite">
        <section>
          <h4 class="text-lg font-semibold mb-2">Subject</h4>
          <dl v-if="parser.info.subject.length" class="bg-gray-50 rounded p-3 font-mono text-sm">
            <div v-for="(field, index) in parser.info.subject" :key="index" class="grid sm:grid-cols-3 gap-1 py-1">
              <dt class="text-gray-600">{{ field.name }}</dt>
              <dd class="sm:col-span-2">{{ field.value }}</dd>
            </div>
          </dl>
          <p v-else class="text-gray-600 text-sm">No subject fields provided.</p>
        </section>
        <section v-if="parser.info.alternativeNames.length">
          <h4 class="text-lg font-semibold mb-2">Subject Alternative Names</h4>
          <ul class="bg-gray-50 rounded p-3 font-mono text-sm">
            <li v-for="(name, index) in parser.info.alternativeNames" :key="index">{{ name }}</li>
          </ul>
        </section>
        <section>
          <h4 class="text-lg font-semibold mb-2">Public Key and Signature</h4>
          <dl class="bg-gray-50 rounded p-3 font-mono text-sm grid sm:grid-cols-2 gap-2">
            <dt class="text-gray-600">Public key</dt>
            <dd>RSA, {{ parser.info.keySize }} bits</dd>
            <dt class="text-gray-600">Signature algorithm</dt>
            <dd>{{ parser.info.signatureAlgorithm }}</dd>
          </dl>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const parser = useCsrParserStore()
const pem = ref('')

function clear() {
  pem.value = ''
  parser.reset()
}

onUnmounted(parser.reset)
</script>
