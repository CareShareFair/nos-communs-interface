import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
} from '@apollo/client'
import { SetContextLink } from '@apollo/client/link/context'

import { env } from '@/config/env'

const httpLink = new HttpLink({
  uri: env.CMS_URL,
})

const authLink = new SetContextLink((prevContext) => {
  const accessToken = env.CMS_ACCESS_TOKEN

  return {
    headers: {
      ...prevContext.headers,
      authorization: accessToken ? `Bearer ${accessToken}` : '',
    },
  }
})

export const client = new ApolloClient({
  link: ApolloLink.from([authLink, httpLink]),
  cache: new InMemoryCache(),
})
