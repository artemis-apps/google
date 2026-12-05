import type { ProviderCall, Providers, TypeProvider } from '@ismou-workspace/app-server';
import {
  CONTACT_TYPE_ID,
  type Contact,
  ContactInputSchema,
  ContactListParamsSchema,
} from '@ismou-workspace/contacts-contracts';
import type { ProviderEntity } from '@ismou-workspace/contracts';
import { type GoogleApiGateway, unlessNotFound } from '../connections/google-api.gateway';
import { parseInput, parseOrRefuse } from '../providing/provider-input';
import {
  contactEntityOf,
  type GooglePerson,
  PERSON_FIELDS,
  personOf,
  personPathOf,
  UPDATABLE_PERSON_FIELDS,
} from './google-person.mapper';

const PEOPLE_API = 'https://people.googleapis.com/v1';
/** The most connections Google gives per page. */
const PAGE_SIZE = 1000;

export interface GoogleContactProvidersOptions {
  google: Pick<GoogleApiGateway, 'request' | 'requestLinked'>;
}

function matches(contact: Contact, search: string | undefined): boolean {
  if (!search) return true;
  const needle = search.toLowerCase();
  return [contact.firstName, contact.lastName, contact.email, contact.company].some((value) =>
    value?.toLowerCase().includes(needle),
  );
}

/**
 * The owner's Google contacts, provided as `contacts.contact`: read and changed at Google,
 * never copied. An account without a linked Google account has none. Their pictures stay at
 * Google: no `photo` or `avatar` operation.
 */
export function createGoogleContactProviders({ google }: GoogleContactProvidersOptions): Providers {
  const personUrl = (contactId: string, query: Record<string, string> = {}) =>
    `${PEOPLE_API}/${personPathOf(contactId)}?${new URLSearchParams(query)}`;

  async function listPeople({ ownerId }: ProviderCall): Promise<GooglePerson[]> {
    const people: GooglePerson[] = [];
    let pageToken: string | undefined;
    do {
      const query = new URLSearchParams({
        personFields: PERSON_FIELDS,
        pageSize: String(PAGE_SIZE),
        ...(pageToken && { pageToken }),
      });
      const page = await google.request<{ connections?: GooglePerson[]; nextPageToken?: string }>(
        ownerId,
        `${PEOPLE_API}/people/me/connections?${query}`,
      );
      if (!page) return [];
      people.push(...(page.body.connections ?? []));
      pageToken = page.body.nextPageToken;
    } while (pageToken);
    return people;
  }

  async function read({ ownerId }: ProviderCall, contactId: string): Promise<ProviderEntity> {
    // Without a linked Google account: a 409, never a 404 (the core would drop its shares).
    const found = await google.requestLinked<GooglePerson>(
      ownerId,
      personUrl(contactId, { personFields: PERSON_FIELDS }),
    );
    return contactEntityOf(found, ownerId);
  }

  const provider: TypeProvider = {
    async list(call, params) {
      const { search } = parseOrRefuse(ContactListParamsSchema, params);
      const { within } = call;
      let contacts: ProviderEntity[];
      if (!within) {
        contacts = (await listPeople(call)).map((person) => contactEntityOf(person, call.ownerId));
      } else if (within.type === CONTACT_TYPE_ID) {
        // A shared contact: itself only, while it still exists.
        const contact = await unlessNotFound(read(call, within.id));
        contacts = contact ? [contact] : [];
      } else {
        contacts = [];
      }
      return contacts.filter(({ data }) => matches(data as Contact, search));
    },

    read,

    async create({ ownerId }, _parentId, input) {
      const fields = await parseInput(ContactInputSchema, input);
      const query = new URLSearchParams({ personFields: PERSON_FIELDS });
      const created = await google.requestLinked<GooglePerson>(
        ownerId,
        `${PEOPLE_API}/people:createContact?${query}`,
        { method: 'POST', body: JSON.stringify(personOf(fields)) },
      );
      return contactEntityOf(created, ownerId);
    },

    async update(call, contactId, { input }) {
      // A contact has no parent: there is nothing to move it to.
      if (!input) return read(call, contactId);
      const fields = await parseInput(ContactInputSchema, input);
      // Google updates a person of a known version only.
      const { etag } = await google.requestLinked<GooglePerson>(
        call.ownerId,
        personUrl(contactId, { personFields: 'metadata' }),
      );
      const updated = await google.requestLinked<GooglePerson>(
        call.ownerId,
        `${PEOPLE_API}/${personPathOf(contactId)}:updateContact?${new URLSearchParams({
          updatePersonFields: UPDATABLE_PERSON_FIELDS,
          personFields: PERSON_FIELDS,
        })}`,
        { method: 'PATCH', body: JSON.stringify({ etag, ...personOf(fields) }) },
      );
      return contactEntityOf(updated, call.ownerId);
    },

    async delete({ ownerId }, contactId) {
      await google.requestLinked(
        ownerId,
        `${PEOPLE_API}/${personPathOf(contactId)}:deleteContact`,
        {
          method: 'DELETE',
        },
      );
    },
  };

  return { [CONTACT_TYPE_ID]: provider };
}
