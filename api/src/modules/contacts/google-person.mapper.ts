import { createHash } from 'node:crypto';
import {
  type Contact,
  type ContactFields,
  ContactSchema,
} from '@ismou-workspace/contacts-contracts';
import type { ProviderEntity } from '@ismou-workspace/contracts';

/** A person of Google's People API, as far as a contact goes. */
export interface GooglePerson {
  resourceName: string;
  etag?: string;
  names?: { givenName?: string; familyName?: string; displayName?: string }[];
  emailAddresses?: { value?: string }[];
  phoneNumbers?: { value?: string }[];
  organizations?: { name?: string }[];
  birthdays?: { date?: { year?: number; month?: number; day?: number } }[];
  metadata?: { sources?: { updateTime?: string }[] };
}

/** What the bridge reads of a person, and writes back. */
export const PERSON_FIELDS = 'names,emailAddresses,phoneNumbers,organizations,birthdays,metadata';
export const UPDATABLE_PERSON_FIELDS = 'names,emailAddresses,phoneNumbers,organizations,birthdays';

const RESOURCE_PREFIX = 'people/';

/**
 * A birthday without its year is kept on 1904: a leap year, so that February 29th stays, and
 * the year that tells it is unknown (the contract says the year may be a guess).
 */
const YEAR_UNKNOWN = 1904;

/** The contact's id: its resource name without `people/` (an id fits in a path). */
export const contactIdOf = (resourceName: string) => resourceName.slice(RESOURCE_PREFIX.length);

/** The person's path in Google's People API (its resource name, the id escaped). */
export const personPathOf = (contactId: string) =>
  `${RESOURCE_PREFIX}${encodeURIComponent(contactId)}`;

/** Where Google Contacts shows a person. */
export const googleContactUrl = (contactId: string) =>
  `https://contacts.google.com/person/${encodeURIComponent(contactId)}`;

/**
 * The seed of the face drawn for a Google contact: Google's photos stay at Google (an avatar is
 * never an outside URL), so each contact gets a stable face from its resource name.
 */
function avatarSeedOf(resourceName: string): string {
  const hex = createHash('sha256').update(resourceName).digest('hex');
  // Shaped as a UUID v4 (version and variant nibbles set).
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

function birthdayOf(person: GooglePerson): string | null {
  const date = person.birthdays?.find(
    (birthday) => birthday.date?.month && birthday.date.day,
  )?.date;
  if (!date?.month || !date.day) return null;
  return `${pad(date.year ?? YEAR_UNKNOWN, 4)}-${pad(date.month)}-${pad(date.day)}`;
}

/**
 * A Google person, as a contact of the owner (whose Google it is): created there by the owner,
 * through Google.
 */
export function contactOf(person: GooglePerson, ownerId: string): Contact {
  const name = person.names?.[0];
  const email = person.emailAddresses?.[0]?.value;
  return {
    firstName: name?.givenName ?? name?.displayName ?? '',
    lastName: name?.givenName ? (name.familyName ?? '') : '',
    // An address the contract refuses is left out rather than failing the whole contact.
    email: email && ContactSchema.shape.email.safeParse(email).success ? email : null,
    phone: person.phoneNumbers?.[0]?.value ?? null,
    company: person.organizations?.[0]?.name ?? null,
    birthday: birthdayOf(person),
    avatar: { kind: 'generated', seed: avatarSeedOf(person.resourceName) },
    createdBy: { accountId: ownerId, appId: 'google' },
  };
}

/** A Google person, in the envelope a provider answers (Google keeps no creation date). */
export function contactEntityOf(person: GooglePerson, ownerId: string): ProviderEntity {
  const id = contactIdOf(person.resourceName);
  const updateTime = person.metadata?.sources?.[0]?.updateTime;
  return {
    id,
    parentId: null,
    url: googleContactUrl(id),
    createdAt: null,
    updatedAt: updateTime ? new Date(updateTime).toISOString() : null,
    data: contactOf(person, ownerId),
  };
}

/** A contact's fields, as Google's person (every field the bridge writes, empty ones cleared). */
export function personOf(fields: ContactFields): Omit<GooglePerson, 'resourceName'> {
  const [year, month, day] = fields.birthday?.split('-').map(Number) ?? [];
  return {
    names: [{ givenName: fields.firstName, familyName: fields.lastName }],
    emailAddresses: fields.email ? [{ value: fields.email }] : [],
    phoneNumbers: fields.phone ? [{ value: fields.phone }] : [],
    organizations: fields.company ? [{ name: fields.company }] : [],
    birthdays:
      month && day
        ? [{ date: { ...(year && year !== YEAR_UNKNOWN && { year }), month, day } }]
        : [],
  };
}
