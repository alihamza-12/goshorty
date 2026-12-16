import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {formatDateOfBirth,validDateOfBirth,validGbLicence,validNiLicence,validUkLicenceLength} from '../src/components/quote/driverValidation';

test('date input formats typing and paste and validates real non-future dates',()=>{
 assert.equal(formatDateOfBirth('02051990'),'02/05/1990');
 assert.equal(formatDateOfBirth('02/05/1990'),'02/05/1990');
 assert.equal(formatDateOfBirth('123'),'12/3');
 assert.equal(formatDateOfBirth('02051990999'),'02/05/1990');
 const today=new Date(2026,10,30);
 for(const good of ['02/05/1990','29/02/2000','30/11/2026']) assert.equal(validDateOfBirth(good,today),true,good);
 for(const bad of ['767767676','31/04/1990','29/02/1900','01/13/1990','00/01/1990','01/12/2026','01/01/1899','02/5/1990']) assert.equal(validDateOfBirth(bad,today),false,bad);
});
test('GB and NI licence structure uses appropriate character types and possible encoded dates',()=>{
 for(const good of [['SMITH','905020','AB9CD'],['LEE99','955020','A99AB'],['JONES','002290','AB123']])assert.equal(validGbLicence(good),true,good.join(' '));
 for(const bad of [['ERTRE','RETRET','45456'],['SMITH','913010','AB123'],['SMITH','902300','AB123'],['SMITH','900000','AB123'],['SMIT1','905020','AB123'],['SMITH','90502','AB123'],['SMITH','905020','45456']])assert.equal(validGbLicence(bad),false,bad.join(' '));
 assert.equal(validNiLicence('12345678'),true);assert.equal(validNiLicence('1234A678'),false);assert.equal(validNiLicence('1234567'),false);
});

test('UK quote requires only exact 5 / 6 / 5 characters',()=>{assert.equal(validUkLicenceLength(['ABCDE','000130','4MH9E']),true);assert.equal(validUkLicenceLength(['12345','ABCDEF','1@!23']),true);for(const parts of [['','', ''],['ABCD','000130','4MH9E'],['ABCDEF','000130','4MH9E'],['ABCDE','00130','4MH9E'],['ABCDE','0001300','4MH9E'],['ABCDE','000130','4MH9'],['ABCDE','000130','4MH9EE']])assert.equal(validUkLicenceLength(parts),false);assert.equal(validUkLicenceLength([null,null,null] as unknown as string[]),false)});
