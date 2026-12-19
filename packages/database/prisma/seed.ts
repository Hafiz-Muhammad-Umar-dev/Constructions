import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const locations: Array<{ city: string; province: string; areas: string[] }> = [
  {
    city: 'Karachi',
    province: 'Sindh',
    areas: ['Clifton', 'DHA', 'Gulshan-e-Iqbal', 'Bahria Town Karachi', 'Scheme 33'],
  },
  {
    city: 'Lahore',
    province: 'Punjab',
    areas: ['DHA Lahore', 'Gulberg', 'Johar Town', 'Bahria Town Lahore', 'Model Town'],
  },
  {
    city: 'Islamabad',
    province: 'Islamabad Capital Territory',
    areas: ['F-7', 'G-11', 'DHA Islamabad', 'Bahria Enclave', 'Gulberg Greens'],
  },
  {
    city: 'Rawalpindi',
    province: 'Punjab',
    areas: ['Bahria Town', 'Gulraiz', 'Satellite Town'],
  },
  {
    city: 'Faisalabad',
    province: 'Punjab',
    areas: ['Madina Town', 'D Ground', 'Peoples Colony'],
  },
  {
    city: 'Multan',
    province: 'Punjab',
    areas: ['Cantt', 'Shah Rukn-e-Alam', 'Buch Villas'],
  },
  {
    city: 'Peshawar',
    province: 'Khyber Pakhtunkhwa',
    areas: ['Hayatabad', 'University Town', 'Cantt'],
  },
  {
    city: 'Quetta',
    province: 'Balochistan',
    areas: ['Jinnah Town', 'Cantt', 'Samungli Road'],
  },
];

const specialties = [
  'Residential Construction',
  'Commercial Construction',
  'Renovation & Remodeling',
  'Interior Fit-out',
  'Structural Engineering',
  'Architecture & Design',
  'Electrical Works',
  'Plumbing & Sanitary',
  'HVAC & Cooling',
  'Painting & Finishing',
  'Roofing & Waterproofing',
  'Landscaping',
];

const projectCategories = [
  'House Construction',
  'Apartment Building',
  'Commercial Building',
  'Office Fit-out',
  'Home Renovation',
  'Interior Design',
  'Boundary Wall & Gate',
  'Roofing',
];

async function main(): Promise<void> {
  let locationCount = 0;

  for (const entry of locations) {
    const citySlug = toSlug(entry.city);
    const rows = [
      { city: entry.city, province: entry.province, area: null, slug: citySlug },
      ...entry.areas.map((area) => ({
        city: entry.city,
        province: entry.province,
        area,
        slug: `${citySlug}-${toSlug(area)}`,
      })),
    ];

    for (const row of rows) {
      await prisma.location.upsert({
        where: { slug: row.slug },
        update: { city: row.city, province: row.province, area: row.area },
        create: {
          slug: row.slug,
          country: 'PK',
          city: row.city,
          province: row.province,
          area: row.area,
        },
      });
      locationCount += 1;
    }
  }

  for (const name of specialties) {
    const slug = toSlug(name);
    await prisma.specialty.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
    });
  }

  for (const name of projectCategories) {
    const slug = toSlug(name);
    await prisma.projectCategory.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
    });
  }

  console.log(
    `Seed complete: ${locationCount} locations, ${specialties.length} specialties, ${projectCategories.length} project categories.`,
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
