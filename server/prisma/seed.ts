import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  addDaysToIsoDate,
  getLocalDateTimeStrings,
  getMondayBasedDayFromIsoDate,
} from '../src/lib/domain';

const prisma = new PrismaClient();

async function main() {
  console.log('Начинаем заполнение базы данных FORMA...');

  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const barberPasswordHash = await bcrypt.hash('barber123', 10);
  const clientPasswordHash = await bcrypt.hash('client123', 10);

  // 1. Тестовые пользователи
  const adminUser = await prisma.user.upsert({
    where: { phone: '+79990000001' },
    update: {
      name: 'Алексей (Администратор)',
      role: 'ADMIN',
      passwordHash: adminPasswordHash,
    },
    create: {
      phone: '+79990000001',
      name: 'Алексей (Администратор)',
      role: 'ADMIN',
      passwordHash: adminPasswordHash,
    },
  });

  const dmitryUser = await prisma.user.upsert({
    where: { phone: '+79990000002' },
    update: {
      name: 'Дмитрий Соколов',
      role: 'BARBER',
      passwordHash: barberPasswordHash,
    },
    create: {
      phone: '+79990000002',
      name: 'Дмитрий Соколов',
      role: 'BARBER',
      passwordHash: barberPasswordHash,
    },
  });

  const artemUser = await prisma.user.upsert({
    where: { phone: '+79990000004' },
    update: {
      name: 'Артем Волков',
      role: 'BARBER',
      passwordHash: barberPasswordHash,
    },
    create: {
      phone: '+79990000004',
      name: 'Артем Волков',
      role: 'BARBER',
      passwordHash: barberPasswordHash,
    },
  });

  const maksimUser = await prisma.user.upsert({
    where: { phone: '+79990000005' },
    update: {
      name: 'Максим Громов',
      role: 'BARBER',
      passwordHash: barberPasswordHash,
    },
    create: {
      phone: '+79990000005',
      name: 'Максим Громов',
      role: 'BARBER',
      passwordHash: barberPasswordHash,
    },
  });

  const clientUser = await prisma.user.upsert({
    where: { phone: '+79990000003' },
    update: {
      name: 'Иван Петров',
      role: 'CLIENT',
      passwordHash: clientPasswordHash,
    },
    create: {
      phone: '+79990000003',
      name: 'Иван Петров',
      role: 'CLIENT',
      passwordHash: clientPasswordHash,
    },
  });

  console.log(`Пользователи готовы (админ id=${adminUser.id}, клиент id=${clientUser.id})`);

  // 2. Профили барберов
  const dmitryBarber = await prisma.barber.upsert({
    where: { userId: dmitryUser.id },
    update: {
      fullName: 'Дмитрий Соколов',
      position: 'Топ-барбер',
      bio: 'Специализируется на классических формах, чистых фейдах и сложной геометрии бороды. Опыт работы — 7 лет.',
      photoUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
      isActive: true,
    },
    create: {
      userId: dmitryUser.id,
      fullName: 'Дмитрий Соколов',
      position: 'Топ-барбер',
      bio: 'Специализируется на классических формах, чистых фейдах и сложной геометрии бороды. Опыт работы — 7 лет.',
      photoUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
      isActive: true,
    },
  });

  const artemBarber = await prisma.barber.upsert({
    where: { userId: artemUser.id },
    update: {
      fullName: 'Артем Волков',
      position: 'Старший барбер',
      bio: 'Эксперт по удлиненным стрижкам, кропу и естественным текстурам, которые легко укладывать дома. Опыт — 5 лет.',
      photoUrl:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
      isActive: true,
    },
    create: {
      userId: artemUser.id,
      fullName: 'Артем Волков',
      position: 'Старший барбер',
      bio: 'Эксперт по удлиненным стрижкам, кропу и естественным текстурам, которые легко укладывать дома. Опыт — 5 лет.',
      photoUrl:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
      isActive: true,
    },
  });

  const maksimBarber = await prisma.barber.upsert({
    where: { userId: maksimUser.id },
    update: {
      fullName: 'Максим Громов',
      position: 'Барбер',
      bio: 'Мастер точных скин-фейдов, стрижек машинкой и аккуратного экспресс-оформления бороды. Опыт — 3 года.',
      photoUrl:
        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
      isActive: true,
    },
    create: {
      userId: maksimUser.id,
      fullName: 'Максим Громов',
      position: 'Барбер',
      bio: 'Мастер точных скин-фейдов, стрижек машинкой и аккуратного экспресс-оформления бороды. Опыт — 3 года.',
      photoUrl:
        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
      isActive: true,
    },
  });

  // 3. Графики работы (0..6, 5 рабочих дней, минимум 2 мастера каждый день, Дмитрий работает сегодня и завтра)
  const { todayDate: todayStr } = getLocalDateTimeStrings();
  const tomorrowStr = addDaysToIsoDate(todayStr, 1);
  const todayDow = getMondayBasedDayFromIsoDate(todayStr);
  const tomorrowDow = getMondayBasedDayFromIsoDate(tomorrowStr);

  const allDays = [0, 1, 2, 3, 4, 5, 6];
  const dmitryAvailableForOff = allDays.filter(
    (d) => d !== todayDow && d !== tomorrowDow
  );
  const dmitryOffDays = dmitryAvailableForOff.slice(0, 2);
  const remainingDays = allDays.filter((d) => !dmitryOffDays.includes(d));
  const artemOffDays = remainingDays.slice(0, 2);
  const maksimOffDays = remainingDays.slice(2, 4);

  const offDaysByBarberId: Record<number, number[]> = {
    [dmitryBarber.id]: dmitryOffDays,
    [artemBarber.id]: artemOffDays,
    [maksimBarber.id]: maksimOffDays,
  };

  for (const barber of [dmitryBarber, artemBarber, maksimBarber]) {
    const offDays = offDaysByBarberId[barber.id];
    for (const dayOfWeek of allDays) {
      const isWorking = !offDays.includes(dayOfWeek);
      await prisma.barberSchedule.upsert({
        where: {
          barberId_dayOfWeek: {
            barberId: barber.id,
            dayOfWeek,
          },
        },
        update: {
          isWorking,
          startTime: '10:00',
          endTime: '20:00',
        },
        create: {
          barberId: barber.id,
          dayOfWeek,
          isWorking,
          startTime: '10:00',
          endTime: '20:00',
        },
      });
    }
  }

  // 4. Услуги (9 услуг)
  const servicesSeed = [
    {
      category: 'Стрижки',
      name: 'Мужская стрижка',
      description: 'Консультация, мытье головы, стрижка ножницами и машинкой, укладка.',
      price: 1800,
      durationMinutes: 60,
    },
    {
      category: 'Стрижки',
      name: 'Стрижка машинкой (1–2 насадки)',
      description: 'Четкая лаконичная форма одной или двумя насадками с окантовкой.',
      price: 1000,
      durationMinutes: 30,
    },
    {
      category: 'Стрижки',
      name: 'Удлиненная стрижка',
      description: 'Работа со средней и большой длиной, проработка текстуры и объема.',
      price: 2200,
      durationMinutes: 60,
    },
    {
      category: 'Стрижки',
      name: 'Детская стрижка',
      description: 'Аккуратная и комфортная стрижка для юных гостей от 5 до 12 лет.',
      price: 1300,
      durationMinutes: 45,
    },
    {
      category: 'Оформление бороды',
      name: 'Моделирование бороды',
      description: 'Построение формы под овал лица, работа шейвером, горячее полотенце и масло.',
      price: 1200,
      durationMinutes: 45,
    },
    {
      category: 'Оформление бороды',
      name: 'Коррекция бороды машинкой',
      description: 'Быстрое выравнивание длины бороды и четкий контур триммером.',
      price: 900,
      durationMinutes: 30,
    },
    {
      category: 'Оформление бороды',
      name: 'Королевское бритье',
      description: 'Классическое бритье опасной бритвой с распариванием и успокаивающим уходом.',
      price: 1500,
      durationMinutes: 45,
    },
    {
      category: 'Комплексы',
      name: 'Стрижка + Борода',
      description: 'Полный уход за образом: мужская стрижка и моделирование бороды.',
      price: 2700,
      durationMinutes: 90,
    },
    {
      category: 'Комплексы',
      name: 'Отец и сын',
      description: 'Совместный визит для двоих: мужская и детская стрижки в одном окне.',
      price: 2800,
      durationMinutes: 90,
    },
  ];

  const servicesByName = new Map<
    string,
    { id: number; name: string; price: number; durationMinutes: number }
  >();

  for (const item of servicesSeed) {
    const existing = await prisma.service.findFirst({
      where: { name: item.name },
    });

    const service = existing
      ? await prisma.service.update({
          where: { id: existing.id },
          data: {
            category: item.category,
            description: item.description,
            price: item.price,
            durationMinutes: item.durationMinutes,
            isActive: true,
          },
        })
      : await prisma.service.create({
          data: {
            category: item.category,
            name: item.name,
            description: item.description,
            price: item.price,
            durationMinutes: item.durationMinutes,
            isActive: true,
          },
        });

    servicesByName.set(service.name, service);
  }

  // Привязка услуг к барберам
  const maksimExcluded = new Set(['Удлиненная стрижка', 'Королевское бритье']);

  for (const service of servicesByName.values()) {
    for (const barber of [dmitryBarber, artemBarber]) {
      await prisma.barberService.upsert({
        where: {
          barberId_serviceId: {
            barberId: barber.id,
            serviceId: service.id,
          },
        },
        update: {},
        create: {
          barberId: barber.id,
          serviceId: service.id,
        },
      });
    }

    if (!maksimExcluded.has(service.name)) {
      await prisma.barberService.upsert({
        where: {
          barberId_serviceId: {
            barberId: maksimBarber.id,
            serviceId: service.id,
          },
        },
        update: {},
        create: {
          barberId: maksimBarber.id,
          serviceId: service.id,
        },
      });
    } else {
      await prisma.barberService.deleteMany({
        where: {
          barberId: maksimBarber.id,
          serviceId: service.id,
        },
      });
    }
  }

  // 5. Тестовые записи и отзывы
  const lastWeekStr = addDaysToIsoDate(todayStr, -5);
  const lastMonthFirstStr = addDaysToIsoDate(todayStr, -20);
  const lastMonthSecondStr = addDaysToIsoDate(todayStr, -14);

  // Выбираем активных на сегодня/завтра дополнительных барберов
  const workingOtherToday =
    [artemBarber, maksimBarber].find(
      (b) => !offDaysByBarberId[b.id].includes(todayDow)
    ) ?? artemBarber;

  const workingTomorrowBarber =
    [artemBarber, maksimBarber, dmitryBarber].find(
      (b) => !offDaysByBarberId[b.id].includes(tomorrowDow)
    ) ?? dmitryBarber;

  interface SeedAppointmentInput {
    clientId: number | null;
    clientName: string;
    clientPhone: string;
    barberId: number;
    date: string;
    startTime: string;
    endTime: string;
    status: 'CONFIRMED' | 'COMPLETED';
    createdBy: 'CLIENT' | 'ADMIN';
    notes: string;
    serviceNames: string[];
    review?: {
      rating: number;
      comment: string;
    };
  }

  const appointmentsSeed: SeedAppointmentInput[] = [
    // 2 актуальные записи на сегодня у Дмитрия
    {
      clientId: null,
      clientName: 'Антон Крылов',
      clientPhone: '+79994445566',
      barberId: dmitryBarber.id,
      date: todayStr,
      startTime: '12:00',
      endTime: '13:00',
      status: 'CONFIRMED',
      createdBy: 'CLIENT',
      notes: 'Виски чуть короче, укладка матовой пастой',
      serviceNames: ['Мужская стрижка'],
    },
    {
      clientId: null,
      clientName: 'Сергей Морозов',
      clientPhone: '+79991112233',
      barberId: dmitryBarber.id,
      date: todayStr,
      startTime: '15:00',
      endTime: '16:30',
      status: 'CONFIRMED',
      createdBy: 'ADMIN',
      notes: 'Запись по телефону, предпочитает плавный низкий фейд',
      serviceNames: ['Стрижка + Борода'],
    },
    // Актуальная запись на сегодня у другого работающего мастера
    {
      clientId: null,
      clientName: 'Кирилл Белов',
      clientPhone: '+79992223344',
      barberId: workingOtherToday.id,
      date: todayStr,
      startTime: '14:00',
      endTime: '14:45',
      status: 'CONFIRMED',
      createdBy: 'ADMIN',
      notes: '',
      serviceNames: ['Моделирование бороды'],
    },
    // Предстоящая запись у тестового клиента Ивана Петрова на завтра (Дмитрий всегда работает завтра)
    {
      clientId: clientUser.id,
      clientName: clientUser.name,
      clientPhone: clientUser.phone,
      barberId: dmitryBarber.id,
      date: tomorrowStr,
      startTime: '12:00',
      endTime: '13:00',
      status: 'CONFIRMED',
      createdBy: 'CLIENT',
      notes: 'Предпочитает укладку матовой глиной',
      serviceNames: ['Мужская стрижка'],
    },
    // Дополнительная актуальная запись на завтра
    {
      clientId: null,
      clientName: 'Егор Тихонов',
      clientPhone: '+79993334455',
      barberId: workingTomorrowBarber.id,
      date: tomorrowStr,
      startTime: '14:00',
      endTime: '14:30',
      status: 'CONFIRMED',
      createdBy: 'CLIENT',
      notes: 'Быстрая стрижка перед деловой встречей',
      serviceNames: ['Стрижка машинкой (1–2 насадки)'],
    },
    // 1 завершенная запись на прошлую неделю у Ивана Петрова к Дмитрию БЕЗ отзыва
    {
      clientId: clientUser.id,
      clientName: clientUser.name,
      clientPhone: clientUser.phone,
      barberId: dmitryBarber.id,
      date: lastWeekStr,
      startTime: '17:00',
      endTime: '18:30',
      status: 'COMPLETED',
      createdBy: 'CLIENT',
      notes: '',
      serviceNames: ['Стрижка + Борода'],
    },
    // 2 завершенные записи на прошлый месяц с отзывами
    {
      clientId: clientUser.id,
      clientName: clientUser.name,
      clientPhone: clientUser.phone,
      barberId: dmitryBarber.id,
      date: lastMonthFirstStr,
      startTime: '11:00',
      endTime: '12:00',
      status: 'COMPLETED',
      createdBy: 'CLIENT',
      notes: '',
      serviceNames: ['Мужская стрижка'],
      review: {
        rating: 5,
        comment:
          'Очень спокойная атмосфера и точная работа. Форма держится уже третью неделю без лишней укладки.',
      },
    },
    {
      clientId: clientUser.id,
      clientName: clientUser.name,
      clientPhone: clientUser.phone,
      barberId: artemBarber.id,
      date: lastMonthSecondStr,
      startTime: '16:00',
      endTime: '17:00',
      status: 'COMPLETED',
      createdBy: 'CLIENT',
      notes: '',
      serviceNames: ['Удлиненная стрижка'],
      review: {
        rating: 5,
        comment:
          'Артем отлично понял запрос по длине и текстуре. Сервис без суеты, обязательно вернусь.',
      },
    },
  ];

  for (const item of appointmentsSeed) {
    const matchedServices = item.serviceNames.map((name) => {
      const svc = servicesByName.get(name);
      if (!svc) {
        throw new Error(`Услуга "${name}" не найдена при сидировании`);
      }
      return svc;
    });

    const totalPrice = matchedServices.reduce((sum, s) => sum + s.price, 0);
    const totalDuration = matchedServices.reduce(
      (sum, s) => sum + s.durationMinutes,
      0
    );

    const existing = await prisma.appointment.findFirst({
      where: {
        barberId: item.barberId,
        date: item.date,
        startTime: item.startTime,
        clientPhone: item.clientPhone,
      },
    });

    const appointment =
      existing ??
      (await prisma.appointment.create({
        data: {
          clientId: item.clientId,
          clientName: item.clientName,
          clientPhone: item.clientPhone,
          barberId: item.barberId,
          date: item.date,
          startTime: item.startTime,
          endTime: item.endTime,
          totalPrice,
          totalDuration,
          status: item.status,
          createdBy: item.createdBy,
          notes: item.notes,
          services: {
            create: matchedServices.map((svc) => ({
              serviceId: svc.id,
              priceAtBooking: svc.price,
              durationAtBooking: svc.durationMinutes,
            })),
          },
        },
      }));

    if (item.review && item.clientId) {
      await prisma.review.upsert({
        where: { appointmentId: appointment.id },
        update: {
          rating: item.review.rating,
          comment: item.review.comment,
        },
        create: {
          appointmentId: appointment.id,
          clientId: item.clientId,
          barberId: item.barberId,
          rating: item.review.rating,
          comment: item.review.comment,
        },
      });
    }
  }

  // 6. Фотогалерея (8 уникальных элементов: 4 HAIRCUT, 4 INTERIOR)
  const gallerySeed = [
    {
      category: 'HAIRCUT',
      caption: 'Классический тейпер и естественная текстура',
      imageUrl:
        'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80',
    },
    {
      category: 'HAIRCUT',
      caption: 'Точный фейд и аккуратный контур висков',
      imageUrl:
        'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=900&q=80',
    },
    {
      category: 'HAIRCUT',
      caption: 'Моделирование бороды и проработка линий',
      imageUrl:
        'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80',
    },
    {
      category: 'HAIRCUT',
      caption: 'Удлиненная форма с легкой матовой укладкой',
      imageUrl:
        'https://images.unsplash.com/photo-1512864084360-7c0c4d0a0845?auto=format&fit=crop&w=900&q=80',
    },
    {
      category: 'INTERIOR',
      caption: 'Атмосфера зала FORMA',
      imageUrl:
        'https://images.pexels.com/photos/3993296/pexels-photo-3993296.jpeg?auto=compress&cs=tinysrgb&w=1000',
    },
    {
      category: 'INTERIOR',
      caption: 'Минималистичные рабочие места мастеров',
      imageUrl:
        'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
    },
    {
      category: 'INTERIOR',
      caption: 'Кофе-бар и зона ожидания',
      imageUrl:
        'https://images.pexels.com/photos/28545156/pexels-photo-28545156.jpeg?auto=compress&cs=tinysrgb&w=1000',
    },
    {
      category: 'INTERIOR',
      caption: 'Профессиональный инструмент и уход за деталями',
      imageUrl:
        'https://images.unsplash.com/photo-1532710093739-9470acff878f?auto=format&fit=crop&w=900&q=80',
    },
  ];

  const allowedGalleryUrls = gallerySeed.map((item) => item.imageUrl);
  await prisma.galleryItem.deleteMany({
    where: { imageUrl: { notIn: allowedGalleryUrls } },
  });

  const existingGallery = await prisma.galleryItem.findMany({
    orderBy: { id: 'asc' },
  });

  for (let i = 0; i < gallerySeed.length; i++) {
    const item = gallerySeed[i];
    const current = existingGallery[i];
    if (!current) {
      await prisma.galleryItem.create({ data: item });
    } else if (
      current.imageUrl !== item.imageUrl ||
      current.category !== item.category ||
      current.caption !== item.caption
    ) {
      await prisma.galleryItem.update({
        where: { id: current.id },
        data: item,
      });
    }
  }

  if (existingGallery.length > gallerySeed.length) {
    const extraIds = existingGallery
      .slice(gallerySeed.length)
      .map((item) => item.id);
    await prisma.galleryItem.deleteMany({
      where: { id: { in: extraIds } },
    });
  }

  console.log('База данных FORMA успешно заполнена!');
}

main()
  .catch((error) => {
    console.error('Ошибка при заполнении базы данных:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
