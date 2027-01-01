import { defineStore } from 'pinia'
import { asn1, pki, util } from 'node-forge'
import type { CsrInfo } from '~/types'

export const useCsrParserStore = defineStore('csr-parser', () => {
  const info = ref<CsrInfo | null>(null)
  const error = ref('')

  function reset() {
    info.value = null
    error.value = ''
  }

  function parse(pem: string) {
    reset()
    // Forge reads only the first PEM block. Avoid showing results for an ambiguous input.
    const request = pem.trim()
    if (!/^-----BEGIN (NEW )?CERTIFICATE REQUEST-----\r?\n[A-Za-z0-9+/=\s]+-----END \1CERTIFICATE REQUEST-----$/.test(request)) {
      error.value = 'Paste a single PEM certificate signing request.'
      return
    }

    try {
      const csr = pki.certificationRequestFromPem(request.replaceAll('NEW CERTIFICATE REQUEST', 'CERTIFICATE REQUEST'))
      if (!csr.publicKey || !('n' in csr.publicKey)) {
        throw new Error('Unsupported public key')
      }

      const extensions = csr.attributes.find(attr => attr.name === 'extensionRequest')?.extensions
      const names: { type: number, value: string, ip?: string }[] =
        extensions?.find(ext => ext.name === 'subjectAltName')?.altNames ?? []
      info.value = {
        subject: csr.subject.attributes.map((attr) => {
          const value = typeof attr.value === 'string' ? attr.value : ''
          return {
            name: attr.shortName || attr.name || attr.type || 'Unknown',
            value: Number(attr.valueTagClass) === asn1.Type.UTF8 ? util.decodeUtf8(value) : value
          }
        }),
        alternativeNames: names.flatMap(({ type, value, ip }) => {
          if (ip) return [ip]
          return [1, 2, 6].includes(type) ? [value] : []
        }),
        keySize: csr.publicKey.n.bitLength(),
        signatureAlgorithm: csr.signatureOid ? pki.oids[csr.signatureOid] || csr.signatureOid : 'Unknown'
      }
    } catch {
      error.value = 'Unable to parse this request. Paste a PEM-encoded RSA certificate signing request.'
    }
  }

  return { info: readonly(info), error: readonly(error), parse, reset }
})
