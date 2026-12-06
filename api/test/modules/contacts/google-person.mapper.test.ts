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

  it('maps every typed value, unknown words of Google becoming custom types', () => {
    const contact = contactOf(
      {
        resourceName: 'people/c9',
        names: [
          { honorificPrefix: 'Dr', givenName: 'Grace', middleName: 'B', familyName: 'Hopper' },
        ],
        nicknames: [{ value: 'Amazing Grace' }],
        emailAddresses: [
          { value: 'g@navy.example', type: 'work' },
          { value: 'g@boat.example', type: 'Boat' },
        ],
        phoneNumbers: [{ value: '1', type: 'workMobile' }],
        addresses: [
          {
            streetAddress: '1 Navy Road',
            extendedAddress: 'Pier 4',
            city: 'Arlington',
            type: 'work',
          },
        ],
        organizations: [{ name: 'Navy', title: 'Rear admiral' }],
        events: [{ date: { year: 1930, month: 6, day: 15 }, type: 'anniversary' }],
        urls: [{ value: 'https://navy.example', type: 'homePage' }],
        relations: [{ person: 'Vincent', type: 'spouse' }],
        biographies: [{ value: 'COBOL.' }],
        memberships: [
          { contactGroupMembership: { contactGroupResourceName: 'contactGroups/myContacts' } },
          { contactGroupMembership: { contactGroupResourceName: 'contactGroups/starred' } },
        ],
      },
      ADA,
    );
    expect(ContactSchema.parse(contact)).toEqual(contact);
    expect(contact).toMatchObject({
      prefix: 'Dr',
      middleName: 'B',
      nickname: 'Amazing Grace',
      email: 'g@navy.example',
      emails: [
        { address: 'g@navy.example', type: 'work', label: null },
        { address: 'g@boat.example', type: 'custom', label: 'Boat' },
      ],
      phones: [{ number: '1', type: 'workMobile', label: null }],
      addresses: [
        { street: '1 Navy Road', neighborhood: 'Pier 4', city: 'Arlington', type: 'work' },
      ],
      jobTitle: 'Rear admiral',
      dates: [{ date: '1930-06-15', type: 'anniversary', label: null }],
      websites: [{ url: 'https://navy.example', type: 'homepage', label: null }],
      relations: [{ name: 'Vincent', type: 'spouse', label: null }],
      note: 'COBOL.',
      favorite: true,
    });
  });

  it('maps contact fields back, clearing the empty ones and the unknown year', () => {
    const {
      avatar: _avatar,
      createdBy: _createdBy,
      ...fields
    } = contactOf(
      {
        resourceName: 'people/c1',
        names: [{ givenName: 'Grace', familyName: 'Hopper' }],
        phoneNumbers: [{ value: '+1 555 0100', type: 'mobile' }],
        emailAddresses: [{ value: 'g@boat.example', type: 'Boat' }],
        birthdays: [{ date: { month: 12, day: 9 } }],
      },
      ADA,
    );
    const person = personOf({ ...fields, favorite: true }, [
      'contactGroups/myContacts',
      'contactGroups/family',
    ]);
    expect(person).toMatchObject({
      names: [{ givenName: 'Grace', familyName: 'Hopper', middleName: '' }],
      nicknames: [],
      emailAddresses: [{ value: 'g@boat.example', type: 'Boat' }],
      phoneNumbers: [{ value: '+1 555 0100', type: 'mobile' }],
      organizations: [],
      birthdays: [{ date: { month: 12, day: 9 } }],
      biographies: [],
    });
    // Its other groups stay; starred follows the favorite.
    expect(
      person.memberships?.map((group) => group.contactGroupMembership?.contactGroupResourceName),
    ).toEqual(['contactGroups/myContacts', 'contactGroups/family', 'contactGroups/starred']);
  });
});
