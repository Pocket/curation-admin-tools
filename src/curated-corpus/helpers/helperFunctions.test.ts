import { DateTime } from 'luxon';
import { CorpusLanguage } from '../../api/generatedTypes';
import { ScheduledSurfaces, UserScheduledSurface } from './definitions';
import {
  applyExcerptFormattingByLanguage,
  applyTitleFormattingByLanguage,
  formatFormLabel,
  getCuratorNameFromLdap,
  getFormattedImageUrl,
  getIABCategoryTreeLabel,
  getLastScheduledDayDiff,
  getLocalDateTimeForGuid,
  getLocaleForScheduledSurface,
  getScheduledSurfaceName,
  readImageFileFromDisk,
} from './helperFunctions';

describe('helperFunctions ', () => {
  describe('scheduled surface locale helpers', () => {
    const surfaces: UserScheduledSurface[] = [
      {
        __typename: 'ScheduledSurface',
        guid: 'NEW_TAB_EN_US',
        name: 'New Tab (en-US)',
        ianaTimezone: 'America/New_York',
      },
      {
        __typename: 'ScheduledSurface',
        guid: 'NEW_TAB_EN_GB',
        name: 'New Tab (en-GB)',
        ianaTimezone: 'Europe/London',
      },
      {
        __typename: 'ScheduledSurface',
        guid: 'NEW_TAB_DE_DE',
        name: 'New Tab (de-DE)',
        ianaTimezone: 'Europe/Berlin',
      },
    ];

    it('derives locale from surface name when available', () => {
      expect(getLocaleForScheduledSurface(surfaces, 'NEW_TAB_EN_GB')).toEqual(
        'en-GB',
      );
    });

    it('falls back to GUID parsing when surface name lacks locale annotation', () => {
      const customSurfaces: UserScheduledSurface[] = [
        {
          __typename: 'ScheduledSurface',
          guid: 'NEW_TAB_ES_ES',
          name: 'New Tab',
          ianaTimezone: 'Europe/Madrid',
        },
      ];

      expect(
        getLocaleForScheduledSurface(customSurfaces, 'NEW_TAB_ES_ES'),
      ).toEqual('es-ES');
    });

    it('defaults to en-US when guid is missing or unknown', () => {
      expect(getLocaleForScheduledSurface(surfaces)).toEqual('en-US');
      expect(getLocaleForScheduledSurface(surfaces, 'UNKNOWN_GUID')).toEqual(
        'en-US',
      );
    });
  });

  describe('getCuratorNameFromLdap function', () => {
    it('should return a curator name in jdoe format when a mozilla ldap string is provided', () => {
      expect(getCuratorNameFromLdap('ad|Mozilla-LDAP|jdoe')).toEqual('jdoe');
    });

    it('should return the same input string when an invalid mozilla ldap string is provided', () => {
      // note that the input string has - instead of |
      expect(getCuratorNameFromLdap('ad-Mozilla-LDAP-jdoe')).toEqual(
        'ad-Mozilla-LDAP-jdoe',
      );
    });

    it('should return the same empty string when an empty string is provided', () => {
      expect(getCuratorNameFromLdap('')).toEqual('');
    });
  });

  describe('getScheduledSurfaceName function', () => {
    it('should return the correct scheduled surface name when its corresponding guid is provided', () => {
      expect(getScheduledSurfaceName(ScheduledSurfaces[0].guid)).toEqual(
        ScheduledSurfaces[0].name,
      );
    });

    it('should return the same input guid string when an incorrect guid is provided', () => {
      expect(getScheduledSurfaceName('BOGUS_GUID')).toEqual('BOGUS_GUID');
    });
  });

  describe('getLocalDateTimeForGuid function', () => {
    const newTabEnUsSurface = {
      name: 'en-US',
      guid: 'NEW_TAB_EN_US',
      ianaTimezone: 'America/New_York',
    };

    const mockGetScheduledSurfacesForUserQueryData = {
      getScheduledSurfacesForUser: [newTabEnUsSurface],
    };

    it('should return the correctly formatted local date time for the NEW_TAB_EN_US guid', () => {
      const dateTimeFromFunction = getLocalDateTimeForGuid(
        newTabEnUsSurface.guid,
        mockGetScheduledSurfacesForUserQueryData,
      );

      const localDateTime = DateTime.local().setZone(
        newTabEnUsSurface.ianaTimezone,
      );

      expect(dateTimeFromFunction).toEqual(
        localDateTime.toFormat('DDD').concat(', ', localDateTime.toFormat('t')),
      );
    });

    it('should return undefined for an incorrect guid', () => {
      const dateTimeFromFunction = getLocalDateTimeForGuid(
        'FAKE_GUID',
        mockGetScheduledSurfacesForUserQueryData,
      );

      expect(dateTimeFromFunction).toEqual(undefined);
    });
  });

  describe('readImageFileFromDisk function', () => {
    const mockReadAsDataUrl = jest.fn();

    const testFileReader = new FileReader();
    testFileReader.readAsDataURL = mockReadAsDataUrl;

    const testFile = new File([''], 'filename', { type: 'text/html' });

    it('does the test', () => {
      readImageFileFromDisk(testFile, undefined, testFileReader);

      expect(mockReadAsDataUrl).toHaveBeenCalledTimes(1);
    });
  });

  describe('getFormattedImageUrl function', () => {
    it('should return the url with pocket image cache prefix', () => {
      const testUrl = 'www.test-image.com';
      const formattedUrl = `https://pocket-image-cache.com/600x300/filters:format(jpg):extract_focal()/${testUrl}`;

      expect(getFormattedImageUrl(testUrl)).toEqual(formattedUrl);
    });

    it('should return fallback url when an empty string is passed', () => {
      expect(getFormattedImageUrl('')).toEqual(
        '/placeholders/collectionSmall.svg',
      );
    });
  });

  describe('formatFormLabel function', () => {
    it('should return the correctly formatted string', () => {
      expect(formatFormLabel('floRAL_street')).toEqual('Floral street');
      expect(formatFormLabel('Article_Quality')).toEqual('Article quality');
      expect(formatFormLabel('MatheMatics')).toEqual('Mathematics');
    });
  });

  describe('getLastScheduledDayDiff function', () => {
    const currentScheduleDate = '2024-01-20';

    it('should return null if the item has no schedule history', () => {
      const scheduledDates: string[] = [];

      expect(
        getLastScheduledDayDiff(currentScheduleDate, scheduledDates),
      ).toBeNull();
    });

    it('should return null if the item has less than 2 schedule history entries', () => {
      const scheduledDates: string[] = ['2024-01-25'];

      expect(
        getLastScheduledDayDiff(currentScheduleDate, scheduledDates),
      ).toBeNull();
    });

    it('should return null if no scheduled date is found before the given date', () => {
      const scheduledDates: string[] = [
        '2024-01-21',
        '2024-02-20',
        '2025-03-15',
      ];

      // current scheduled date is Jan 20, 2024. scheduled dates array has no dates before that
      expect(
        getLastScheduledDayDiff(currentScheduleDate, scheduledDates),
      ).toBeNull();
    });

    it('should return the correct day difference for the most recent scheduled date before current schedule date', () => {
      const scheduledDates: string[] = [
        '2024-02-20',
        '2024-03-20',
        '2022-03-15',
      ];

      const result = getLastScheduledDayDiff(
        currentScheduleDate,
        scheduledDates,
      );

      // current scheduled date is Jan 20, 2024. scheduled dates array has Mar 15, 2022
      const expected = Math.abs(
        Math.ceil(
          (new Date(currentScheduleDate).getTime() -
            new Date(scheduledDates[2]).getTime()) /
            (1000 * 3600 * 24),
        ),
      );
      expect(result).toBe(expected);
    });
  });

  describe('applyExcerptFormattingByLanguage function', () => {
    it('should default to EN_US formatting for excerpt if language is not EN or DE', () => {
      expect(
        applyExcerptFormattingByLanguage(
          CorpusLanguage.It,
          'italian - "excerpt\'s"',
        ),
      ).toEqual('italian - “excerpt’s”');
    });
    it('should use EN_US formatting for excerpt if language is EN', () => {
      expect(
        applyExcerptFormattingByLanguage(
          CorpusLanguage.En,
          'example excerpt in English Language "sample\'s"',
        ),
      ).toEqual('example excerpt in English Language “sample’s”');
    });
    it('should use DE_DE formatting for excerpt if language is DE', () => {
      expect(
        applyExcerptFormattingByLanguage(
          CorpusLanguage.De,
          '«Meeresregionen» – in die pelagischen "Zonen" – verlegt',
        ),
      ).toEqual('„Meeresregionen” – in die pelagischen „Zonen” – verlegt');
    });
  });

  describe('applyTitleFormattingByLanguage function', () => {
    it('should default to EN_US formatting for title if language is not EN or DE', () => {
      expect(
        applyTitleFormattingByLanguage(CorpusLanguage.Es, "spanish-title's"),
      ).toEqual('Spanish-Title’s');
    });
    it('should use EN_US formatting for title if language is EN', () => {
      expect(
        applyTitleFormattingByLanguage(
          CorpusLanguage.En,
          'example Title in english Language "sample"',
        ),
      ).toEqual('Example Title in English Language “Sample”');
    });
    it('should use DE_DE formatting for title if language is DE', () => {
      // title (German language) no capitalization should be applied
      expect(
        applyTitleFormattingByLanguage(
          CorpusLanguage.De,
          '«Meeresregionen» – in die »pelagischen« Zonen – verlegt',
        ),
      ).toEqual('„Meeresregionen” – in die „pelagischen” Zonen – verlegt');
    });
  });

  describe('getIABCategoryTreeLabel function', () => {
    it('should return full hierarchy for a Tier 4 IAB category', () => {
      const iabLabel = getIABCategoryTreeLabel('IAB-3.0', '341'); // Urban AC Music (Tier 4)
      expect(iabLabel).toEqual(
        'Entertainment → Music → Adult Contemporary Music → Urban AC Music',
      );
    });
    it('should return full hierarchy for a Tier 3 IAB category', () => {
      const iabLabel = getIABCategoryTreeLabel('IAB-3.0', '339'); // Adult Contemporary Music (Tier 3)
      expect(iabLabel).toEqual(
        'Entertainment → Music → Adult Contemporary Music',
      );
    });
    it('should return full hierarchy for a Tier 2 IAB category', () => {
      const iabLabel = getIABCategoryTreeLabel('IAB-3.0', '338'); // Music (Tier 2)
      expect(iabLabel).toEqual('Entertainment → Music');
    });
    it('should return only the IAB category name for a Tier 1 IAB category', () => {
      const iabLabel = getIABCategoryTreeLabel('IAB-3.0', 'JLBCU7'); // Entertainment (Tier 1)
      expect(iabLabel).toEqual('Entertainment');
    });
    it('should return an empty string for an unknown IAB category code', () => {
      const label = getIABCategoryTreeLabel('IAB-3.0', 'unknown_code');
      expect(label).toEqual('');
    });
    it('should return an empty string for an unknown taxonomy version', () => {
      const label = getIABCategoryTreeLabel('unknown_taxonomy_version', '341');
      expect(label).toEqual('');
    });
  });
});
