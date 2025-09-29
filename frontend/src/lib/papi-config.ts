import { contracts, passet } from '@polkadot-api/descriptors'
import { createReviveSdk } from '@polkadot-api/sdk-ink'
import { createClient } from 'polkadot-api'
import { withPolkadotSdkCompat } from 'polkadot-api/polkadot-sdk-compat'
import { getWsProvider } from 'polkadot-api/ws-provider/web'

const PASSET_HUB_URL = "wss://testnet-passet-hub.polkadot.io"

const client = createClient(
  withPolkadotSdkCompat(getWsProvider(PASSET_HUB_URL)),
)

const typedApi = client.getTypedApi(passet)

export const flipperSdk = createReviveSdk(typedApi, contracts.contract)