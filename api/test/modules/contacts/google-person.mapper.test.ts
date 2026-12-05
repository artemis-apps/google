import { ContactSchema } from '@ismou-workspace/contacts-contracts';
import { AvatarSchema } from '@ismou-workspace/contracts';
import { describe, expect, it } from 'vitest';
import {
  contactEntityOf,
  contactOf,
  personOf,
} from '../../../src/modules/contacts/google-person.mapper';

const ADA = '0a7d3c52-6f1e-4b8a-9c2d-1e4f5a6b7c8d';

describe('Google people, as contacts', () => {
  it('maps a person to a contact of the owner, following the contract', () => {
    const entity = contactEntityOf(
      {
        resourceName: 'people/c123',
        names: [{ givenName: 'Grace', familyName: 'Hopper' }],
        emailAddresses: [{ value: 'grace@example.com' }],
        phoneNumbers: [{ value: '+1 555 0100' }],
        organizations: [{ name: 'Navy' }],
        birthdays: [{ date: { month: 12, day: 9 } }],
        metadata: { sources: [{ updateTime: '2026-01-02T03:04:05Z' }] },
      },
      ADA,
    );

    expect(entity).toMatchObject({
      id: 'c123',
      parentId: null,
      url: 'https://contacts.google.com/person/c123',
      createdAt: null,
      updatedAt: '2026-01-02T03:04:05.000Z',
    });
    expect(ContactSchema.parse(entity.data)).toEqual(entity.data);
    expect(entity.data).toMatchObject({
      firstName: 'Grace',
      lastName: 'Hopper',
      email: 'grace@example.com',
      company: 'Navy',
      // No year at Google: a leap year stands in, so that February 29th would stay.
      birthday: '1904-12-09',
      createdBy: { accountId: ADA, appId: 'google' },
    });
  });

  it('leaves out an address the contract refuses', () => {
    const contact = contactOf(
      { resourceName: 'people/c1', emailAddresses: [{ value: 'not an address' }] },
      ADA,
    );
    expect(contact.email).toBeNull();
  });

  it('draws the same face for a person every time, never showing an outside picture', () => {
    const first = contactOf({ resourceName: 'people/c1' }, ADA).avatar;
    expect(AvatarSchema.parse(first)).toEqual(first);
    expect(contactOf({ resourceName: 'people/c1' }, ADA).avatar).toEqual(first);
    expect(contactOf({ resourceName: 'people/c2' }, ADA).avatar).not.toEqual(first);
  });

  it('maps contact fields back, clearing the empty ones and the unknown year', () => {
    expect(
      personOf({
        firstName: 'Grace',
        lastName: 'Hopper',
        email: null,
        phone: '+1 555 0100',
        company: null,
        birthday: '1904-12-09',
      }),
    ).toEqual({
      names: [{ givenName: 'Grace', familyName: 'Hopper' }],
      emailAddresses: [],
      phoneNumbers: [{ value: '+1 555 0100' }],
      organizations: [],
      birthdays: [{ date: { month: 12, day: 9 } }],
    });
  });
});
