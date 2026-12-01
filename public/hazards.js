/* Next Step, one pack per kind of disaster. California only; a state can be added later as new packs.
   The wildfire pack is the original content in content.js. Every other pack's sourced lines come from the research
   in docs/disasters/<name>.md and cite only that pack's sources in sources.json. A pack without checked sources
   (another disaster, or a loss outside California) gives general help only: no deadline, amount, right or
   coverage statement. Spanish is an unreviewed draft, listed for a native speaker in docs/disasters/spanish-lines.md. */
(function () {
  'use strict';
  var C = window.NS_CONTENT;
  var M = C.M;
  var ORDER = ['wildfire', 'earthquake', 'storm', 'flood', 'mudslide', 'other', 'outside'];
  var LABEL = {
    wildfire: M('A wildfire', 'Un incendio forestal'),
    earthquake: M('An earthquake', 'Un terremoto'),
    storm: M('Wind or a storm', 'Viento o una tormenta'),
    flood: M('A flood', 'Una inundación'),
    mudslide: M('A mudslide or debris flow', 'Un deslizamiento de lodo o de escombros'),
    other: M('Something else', 'Otra cosa'),
    outside: M('It happened outside California', 'Pasó fuera de California')
  };
  var CHECKED = { wildfire: true, earthquake: true, storm: true, flood: true, mudslide: true, other: false, outside: false };
  var GENERAL_LINE = M('General help. Rules depend on your policy.', 'Ayuda general. Las reglas dependen de su póliza.');
  var OUTSIDE_LINE = M('The rules here are for California.', 'Las reglas de aquí son para California.');
  var NOT_NOTICE = M('This letter is not a formal legal notice.', 'Esta carta no es un aviso legal formal.');

  /* How the plain basic letter names what happened (the letter stays in English; the Spanish is its copy). */
  var LETTER_WHAT = {
    wildfire: M('which was affected by the California wildfire.', 'afectada por el incendio forestal de California.'),
    earthquake: M('which was damaged in an earthquake in California.', 'dañada por un terremoto en California.'),
    storm: M('which was damaged by wind or a storm in California.', 'dañada por viento o una tormenta en California.'),
    flood: M('which was damaged by a flood in California.', 'dañada por una inundación en California.'),
    mudslide: M('which was damaged by a mudslide or debris flow in California.', 'dañada por un deslizamiento de lodo o de escombros en California.'),
    other: M('which was damaged in a disaster in California.', 'dañada por un desastre en California.'),
    outside: M('which was damaged in a disaster.', 'dañada por un desastre.')
  };

  /* The lead line of the Steps page. */
  var STEPS_LEAD = {
    earthquake: M('The usual steps of an earthquake claim in California. Yours may differ. Your policy decides.', 'Los pasos habituales de un reclamo por terremoto en California. Los suyos pueden ser distintos. Lo que cuenta es su póliza.'),
    storm: M('The usual steps of a wind or storm claim in California. Yours may differ. Your policy decides.', 'Los pasos habituales de un reclamo por viento o tormenta en California. Los suyos pueden ser distintos. Lo que cuenta es su póliza.'),
    flood: M('The usual steps of a flood claim in California. Yours may differ. Your policy decides.', 'Los pasos habituales de un reclamo por inundación en California. Los suyos pueden ser distintos. Lo que cuenta es su póliza.'),
    mudslide: M('The usual steps of a mudslide or debris flow claim in California. Yours may differ. Your policy decides.', 'Los pasos habituales de un reclamo por deslizamiento de lodo o de escombros en California. Los suyos pueden ser distintos. Lo que cuenta es su póliza.')
  };

  /* Steps of a claim, per pack. Each card cites the pack's own sources. */
  var STEPS = {
    earthquake: [
      { src: [26, 27, 28], label: M('Right after the earthquake', 'Justo después del terremoto'),
        title: M('Tell your insurer about the damage as soon as you can.', 'Informe a su aseguradora de los daños lo antes posible.'),
        steps: [
          M('Report damage, or damage you suspect, to your insurer as soon as possible. You can report it by phone.', 'Informe a su aseguradora de los daños, o de los que sospeche, lo antes posible. Puede hacerlo por teléfono.'),
          M('Your insurer must open a claim when it gets your report. If it refuses, call the California Department of Insurance right away.', 'Su aseguradora debe abrir un reclamo cuando recibe su aviso. Si se niega, llame de inmediato al Departamento de Seguros de California.'),
          M('Even if you think the damage is under your deductible, or you have no earthquake policy, tell your agent and insurer in writing that you have a loss.', 'Aunque crea que los daños no superan su deducible, o no tenga póliza de terremoto, avise por escrito a su agente y a su aseguradora que tiene una pérdida.'),
          M('Take pictures of the damage before you clean up.', 'Tome fotos de los daños antes de limpiar.')] },
      { src: [26], label: M('What a policy may cover', 'Lo que una póliza puede cubrir'),
        title: M('Earthquake insurance is a separate policy.', 'El seguro de terremoto es una póliza aparte.'),
        steps: [
          M('Homeowners and renters policies do not cover earthquake damage. Earthquake insurance is a separate policy.', 'Las pólizas de propietarios y de inquilinos no cubren los daños por terremoto. El seguro de terremoto es una póliza aparte.'),
          M('California law says homeowners and renters insurance must cover fire caused by or following an earthquake, even without earthquake insurance.', 'La ley de California dice que el seguro de propietarios y de inquilinos debe cubrir el incendio causado por un terremoto o que le sigue, aunque no tenga seguro de terremoto.'),
          M('Do not assume the damage is not covered. Loss from explosion, theft or breaking glass caused by an earthquake may be covered by a homeowners or renters policy.', 'No suponga que los daños no están cubiertos. Una póliza de propietarios o de inquilinos puede cubrir la pérdida por explosión, robo o rotura de vidrios causada por un terremoto.')] },
      { src: [26, 28], label: M('The adjuster’s inspection', 'La inspección del ajustador'),
        title: M('Make sure they see all of the damage, including what is hidden.', 'Asegúrese de que vean todos los daños, también los ocultos.'),
        steps: [
          M('Ask the company to assign a claim adjuster and set the inspection as soon as possible.', 'Pida a la compañía que asigne un ajustador y programe la inspección lo antes posible.'),
          M('Make sure they inspect hidden areas such as basements, crawl spaces, slabs and raised foundations. If you find more damage later, report it and ask for another inspection.', 'Asegúrese de que revisen las zonas ocultas, como sótanos, entretechos bajos (crawl spaces), losas y cimientos elevados. Si después encuentra más daños, repórtelos y pida otra inspección.'),
          M('If the adjuster says the damage does not exceed your deductible, get an independent opinion from a licensed structural engineer or an experienced contractor.', 'Si el ajustador dice que los daños no superan su deducible, pida una opinión independiente a un ingeniero estructural con licencia o a un contratista con experiencia.')] },
      { src: [26, 28], label: M('Time limits and payment', 'Plazos y pagos'),
        title: M('Report early, and read before you sign.', 'Avise pronto, y lea antes de firmar.'),
        steps: [
          M('An insurer can deny a claim that is not reported within one year of when you first noticed the damage, or should have noticed it.', 'Una aseguradora puede rechazar un reclamo que no se reporte dentro de un año desde que usted notó los daños por primera vez, o debió notarlos.'),
          M('CEA loss of use coverage never has a deductible. CEA homeowners policies include the first $1,500 for emergency repairs with no deductible.', 'La cobertura de pérdida de uso de la CEA nunca tiene deducible. Las pólizas de propietarios de la CEA incluyen los primeros $1,500 para reparaciones de emergencia sin deducible.'),
          M('Do not sign releases or waivers without proper advice, and read both sides of checks for “final” or “release” wording.', 'No firme liberaciones (releases) ni renuncias sin la asesoría adecuada, y lea ambos lados de los cheques por si dicen “final” o “release”.')] },
      { src: [29], label: M('If you disagree', 'Si no está de acuerdo'),
        title: M('Ask for the decision in writing, then ask for a review.', 'Pida la decisión por escrito y luego pida una revisión.'),
        steps: [
          M('A denial must be in writing, give the reasons, and say that the Department of Insurance can review it.', 'Un rechazo debe darse por escrito, dar las razones y decir que el Departamento de Seguros puede revisarlo.'),
          M('The department hotline can send a Request for Assistance form to open a claims review.', 'La línea del departamento puede enviarle un formulario de solicitud de asistencia (Request for Assistance) para abrir una revisión del reclamo.')] }
    ],
    storm: [
      { src: [30, 32], label: M('Right after the storm', 'Justo después de la tormenta'),
        title: M('Photograph the damage and stop it from getting worse.', 'Fotografíe los daños y evite que empeoren.'),
        steps: [
          M('Photograph the damage, find your policy and check your deductible.', 'Fotografíe los daños, busque su póliza y revise su deducible.'),
          M('If repair will cost more than your deductible, notify your insurer and open a claim.', 'Si la reparación costará más que su deducible, avise a su aseguradora y abra un reclamo.'),
          M('Make temporary repairs to prevent further damage, and keep records of all cleanup and repair costs. Do not make permanent repairs until the adjuster sees the damage.', 'Haga reparaciones temporales para evitar más daños y guarde constancia de todos los gastos de limpieza y reparación. No haga reparaciones permanentes hasta que el ajustador vea los daños.')] },
      { src: [30, 31, 33], label: M('What a policy may cover', 'Lo que una póliza puede cubrir'),
        title: M('Wind and rain damage is different from a flood.', 'Los daños por viento y lluvia son distintos de una inundación.'),
        steps: [
          M('Homeowners policies do not cover flood damage, but would generally pay for rain coming through a hole in the roof or a broken window made by strong winds.', 'Las pólizas de propietarios no cubren los daños por inundación, pero en general pagan la lluvia que entra por un agujero en el techo o una ventana rota por vientos fuertes.'),
          M('Damage from fallen trees is generally covered under standard homeowners policies, with possible exceptions.', 'Los daños por árboles caídos en general están cubiertos por las pólizas de propietarios comunes, con posibles excepciones.'),
          M('If you rent, your belongings are typically not covered by the landlord’s homeowners policy.', 'Si alquila, sus pertenencias por lo general no están cubiertas por la póliza de propietario de su arrendador.'),
          M('The California FAIR Plan does not cover storm damage unless you also bought a difference in conditions policy.', 'El FAIR Plan de California no cubre los daños por tormenta, salvo que también haya comprado una póliza de diferencia de condiciones (difference in conditions).')] },
      { src: [30, 31], label: M('Working with the adjuster', 'Cómo tratar con el ajustador'),
        title: M('Keep a diary, and compare their estimate with your own.', 'Lleve un diario y compare su presupuesto con el suyo.'),
        steps: [
          M('Get a complete copy of your policy. The law requires your insurer to provide it free within 30 days of your request.', 'Pida una copia completa de su póliza. La ley obliga a su aseguradora a dársela gratis dentro de los 30 días siguientes a su pedido.'),
          M('Keep a claim diary. If the adjuster says something is excluded or limited, ask them to point to the specific provision in the policy.', 'Lleve un diario del reclamo. Si el ajustador dice que algo está excluido o limitado, pida que le indique la cláusula exacta de la póliza.'),
          M('Get at least one repair estimate to compare with the insurer’s.', 'Consiga al menos un presupuesto de reparación para compararlo con el de la aseguradora.'),
          M('Before hiring a contractor, check the license with the Contractors State License Board.', 'Antes de contratar a un contratista, verifique su licencia con la Junta Estatal de Licencias de Contratistas.')] },
      { src: [32, 29], label: M('If you disagree', 'Si no está de acuerdo'),
        title: M('Get your own opinion before you give up.', 'Busque su propia opinión antes de darse por vencido.'),
        steps: [
          M('If an adjuster says damage is not covered and you think it should be, get an independent professional opinion before giving up.', 'Si un ajustador dice que los daños no están cubiertos y usted cree que sí, pida la opinión de un profesional independiente antes de darse por vencido.'),
          M('A denial must be in writing and give the reasons. The Department of Insurance hotline can send a Request for Assistance form.', 'Un rechazo debe darse por escrito y dar las razones. La línea del Departamento de Seguros puede enviarle un formulario de solicitud de asistencia (Request for Assistance).')] }
    ],
    flood: [
      { src: [33, 34, 35, 30], label: M('Right after the flood', 'Justo después de la inundación'),
        title: M('Start the flood claim as soon as you can.', 'Abra el reclamo por inundación lo antes posible.'),
        steps: [
          M('Most flood insurance is a federal policy from the National Flood Insurance Program (NFIP), run by FEMA. Standard homeowners insurance does not cover flood.', 'La mayoría de los seguros de inundación son pólizas federales del Programa Nacional de Seguro contra Inundaciones (NFIP), a cargo de FEMA. El seguro de propietarios común no cubre las inundaciones.'),
          M('Start your claim as soon as possible, even before you return to the property. To report an NFIP claim, call 1-800-638-6620.', 'Abra su reclamo lo antes posible, incluso antes de volver a la propiedad. Para reportar un reclamo del NFIP, llame al 1-800-638-6620.'),
          M('An adjuster should contact you within 48 hours of your report.', 'Un ajustador debería comunicarse con usted dentro de las 48 horas siguientes a su aviso.'),
          M('Rain that came in through a roof or window damaged by wind may be a homeowners claim, not a flood claim.', 'La lluvia que entró por un techo o una ventana dañados por el viento puede ser un reclamo de la póliza de propietarios, no de inundación.')] },
      { src: [34, 35], label: M('Before the adjuster comes', 'Antes de que venga el ajustador'),
        title: M('Keep everything until the adjuster has seen it.', 'Guarde todo hasta que el ajustador lo vea.'),
        steps: [
          M('Do not throw anything away before the adjuster sees it, unless it is a health hazard. Keep samples of carpet, flooring, curtains or blinds.', 'No tire nada antes de que el ajustador lo vea, salvo que sea un peligro para la salud. Guarde muestras de alfombra, piso, cortinas o persianas.'),
          M('Photograph and video all damage, including water lines.', 'Tome fotos y video de todos los daños, incluidas las marcas que dejó el agua.'),
          M('List each damaged item with a description, value, quantity and approximate age.', 'Haga una lista de cada artículo dañado con su descripción, valor, cantidad y edad aproximada.'),
          M('Ask the adjuster to show their Flood Control Number card and a government-issued photo ID.', 'Pida al ajustador que le muestre su tarjeta con el número de control de inundaciones (Flood Control Number) y una identificación oficial con foto.')] },
      { src: [35], label: M('Documents and payment', 'Documentos y pagos'),
        title: M('Send your documents on time.', 'Envíe sus documentos a tiempo.'),
        steps: [
          M('Send the documents that support your claim within 60 days of the flood, or within the time your adjuster or insurer gives.', 'Envíe los documentos que respaldan su reclamo dentro de los 60 días siguientes a la inundación, o dentro del plazo que le dé su ajustador o su aseguradora.'),
          M('You may ask for an advance partial payment.', 'Puede pedir un pago parcial por adelantado.'),
          M('If you find more damage or a missed item, you can ask for an additional payment at any time.', 'Si encuentra más daños o algo que se pasó por alto, puede pedir un pago adicional en cualquier momento.')] },
      { src: [37, 36, 33], label: M('If your flood claim is denied', 'Si rechazan su reclamo por inundación'),
        title: M('Ask why in writing, then you can appeal to FEMA.', 'Pida el motivo por escrito; después puede apelar ante FEMA.'),
        steps: [
          M('Ask the adjuster in writing for the policy wording they relied on, and copies of all reports and estimates.', 'Pida al ajustador por escrito el texto de la póliza en el que se basó, y copias de todos los informes y presupuestos.'),
          M('You can appeal to FEMA within 60 calendar days of the date written on the denial letter. There is no fee.', 'Puede apelar ante FEMA dentro de los 60 días calendario desde la fecha escrita en la carta de rechazo. No tiene costo.'),
          M('A lawsuit must be filed within one year of the denial, and an appeal does not extend that year.', 'Una demanda debe presentarse dentro de un año desde el rechazo, y una apelación no extiende ese año.'),
          M('The California Department of Insurance does not regulate NFIP policies.', 'El Departamento de Seguros de California no regula las pólizas del NFIP.')] }
    ],
    mudslide: [
      { src: [38, 39, 41, 34], label: M('Is it covered?', '¿Está cubierto?'),
        title: M('What caused the flow matters.', 'Importa qué causó el deslizamiento.'),
        steps: [
          M('Homeowners policies generally exclude mudslides, debris flows and landslides. Read your own policy.', 'Las pólizas de propietarios en general excluyen los deslizamientos de lodo, de escombros y de tierra. Lea su propia póliza.'),
          M('If a wildfire was the efficient proximate cause of the flow, there may be coverage under the homeowners policy. File with your homeowners insurer first.', 'Si un incendio forestal fue la causa próxima eficiente (efficient proximate cause) del deslizamiento, puede haber cobertura en la póliza de propietarios. Presente el reclamo primero a su aseguradora de propietarios.'),
          M('If you have proof that a fire caused the flow, give that proof to your insurer.', 'Si tiene pruebas de que un incendio causó el deslizamiento, entréguelas a su aseguradora.'),
          M('An NFIP flood policy covers mudflow, but not landslides or other earth movement.', 'Una póliza de inundación del NFIP cubre el flujo de lodo, pero no los deslizamientos de tierra ni otros movimientos de tierra.')] },
      { src: [38, 29], label: M('Making the claim', 'Cómo hacer el reclamo'),
        title: M('Get your policy, and protect the home.', 'Consiga su póliza y proteja la vivienda.'),
        steps: [
          M('Ask for a copy of your policy and all endorsements. The law requires the insurer to provide it free within 30 days of your request.', 'Pida una copia de su póliza y de todos sus anexos. La ley obliga a la aseguradora a dársela gratis dentro de los 30 días siguientes a su pedido.'),
          M('Make temporary repairs to prevent further damage, and keep the receipts.', 'Haga reparaciones temporales para evitar más daños y guarde los recibos.'),
          M('Do not make extensive permanent repairs until the adjuster has seen the damage.', 'No haga reparaciones permanentes importantes hasta que el ajustador haya visto los daños.')] },
      { src: [38], label: M('If the claim is denied', 'Si rechazan el reclamo'),
        title: M('Ask for the reason and the policy language.', 'Pida el motivo y el texto de la póliza.'),
        steps: [
          M('The insurer must explain the reason and give the specific policy language it relied on.', 'La aseguradora debe explicar el motivo e indicar el texto exacto de la póliza en el que se basó.'),
          M('You can file a Request for Assistance with the Department of Insurance.', 'Puede presentar una solicitud de asistencia (Request for Assistance) ante el Departamento de Seguros.'),
          M('For an NFIP flood policy, contact FEMA about the appeal process.', 'Si es una póliza de inundación del NFIP, comuníquese con FEMA sobre el proceso de apelación.')] },
      { src: [38], label: M('If nothing covers it', 'Si nada lo cubre'),
        title: M('Ask about other help.', 'Pregunte por otras ayudas.'),
        steps: [
          M('If a Local Assistance Center is open, ask local and state officials there about special help.', 'Si hay un Centro de Asistencia Local abierto, pregunte allí a los funcionarios locales y estatales por ayudas especiales.'),
          M('If the President declares a state of emergency, there may be help from FEMA or low-interest loans from the Small Business Administration.', 'Si el Presidente declara un estado de emergencia, puede haber ayuda de FEMA o préstamos a bajo interés de la Administración de Pequeños Negocios (SBA).'),
          M('If you believe someone else’s actions caused the slide, talk to an attorney about legal options.', 'Si cree que las acciones de otra persona causaron el deslizamiento, consulte a un abogado sobre sus opciones legales.')] }
    ],
    general: [
      { general: true, src: [], label: M('What usually helps', 'Lo que suele ayudar'),
        title: M('General help. Rules depend on your policy.', 'Ayuda general. Las reglas dependen de su póliza.'),
        steps: [
          M('Ask your insurer in writing, and keep a copy.', 'Escriba a su aseguradora y guarde una copia.'),
          M('Get a full copy of your policy and its declarations page.', 'Pida una copia completa de su póliza y de su página de declaraciones.'),
          M('Keep a claim diary with names, dates and what was said.', 'Lleve un diario del reclamo con nombres, fechas y lo que se dijo.'),
          M('Take photos of the damage before cleanup, and keep receipts.', 'Tome fotos de los daños antes de limpiar y guarde los recibos.'),
          M('If they say something is not included, ask them to point to the policy wording.', 'Si le dicen que algo no está incluido, pida que le indiquen el texto de la póliza.')] }
    ]
  };

  /* Extra checklist lines for the call and visit sheets, by pack and section. Each cites the pack's own source. */
  function G(t, src, only) { var o = { t: t, src: src || [] }; if (!src) o.general = true; if (only) o.only = only; return o; }
  var SHEET_ADD = {
    earthquake: {
      call: { 'While you talk': [G('Take notes on every call: the name and title of the person, the date and time, what you talked about, and what they said would happen next.', [26])] },
      visit: {
        'What to show them and ask': [
          G('Make sure they inspect hidden areas such as basements, crawl spaces, slabs and raised foundations.', [26]),
          G('If they say the damage does not exceed your deductible, you can get an independent opinion from a licensed structural engineer or an experienced contractor.', [28])],
        'What to photograph': [G('Take pictures of the damage before you clean up.', [27])]
      }
    },
    storm: {
      call: { 'What to ask for': [G('If the adjuster says something is excluded, limited or has conditions, ask them to point to the specific provision in the policy.', [30])] },
      visit: {
        'What to have ready': [G('At least one repair estimate of your own, to compare with the insurer’s.', [30])],
        'What to photograph': [G('Take pictures and keep records of all cleanup and repair costs.', [30])]
      }
    },
    flood: {
      call: {
        'Before you call': [G('Have your policy number if you can.', [34])],
        'What to ask for': [G('Ask where to send your documents.', [35])],
        'While you talk': [G('Keep a log of every conversation: the date, the time, the representative’s name, the assigned adjuster, and what was discussed.', [35])]
      },
      visit: {
        'What to show them and ask': [
          G('Ask to see their Flood Control Number card and a government-issued photo ID.', [34]),
          G('Keep samples of carpet, flooring, curtains or blinds for the adjuster.', [34])],
        'What to photograph': [
          G('Photograph and video all damage, including water lines, and the make, model and serial number of appliances and electronics.', [34]),
          G('Separate damaged from undamaged property.', [35])]
      }
    },
    mudslide: {
      call: { 'What to ask for': [G('If they deny the claim, ask for the reason and the specific policy language the decision was based on.', [38])] },
      visit: {
        'What to have ready': [G('Any proof that a fire caused the flow.', [41]), G('Receipts for temporary repairs you made to prevent further damage.', [29])]
      }
    }
  };
  var SHEET_ES = {
    'Take notes on every call: the name and title of the person, the date and time, what you talked about, and what they said would happen next.': 'Tome notas de cada llamada: el nombre y el cargo de la persona, la fecha y la hora, de qué hablaron y qué le dijeron que pasaría después.',
    'Make sure they inspect hidden areas such as basements, crawl spaces, slabs and raised foundations.': 'Asegúrese de que revisen las zonas ocultas, como sótanos, entretechos bajos (crawl spaces), losas y cimientos elevados.',
    'If they say the damage does not exceed your deductible, you can get an independent opinion from a licensed structural engineer or an experienced contractor.': 'Si le dicen que los daños no superan su deducible, puede pedir una opinión independiente a un ingeniero estructural con licencia o a un contratista con experiencia.',
    'Take pictures of the damage before you clean up.': 'Tome fotos de los daños antes de limpiar.',
    'If the adjuster says something is excluded, limited or has conditions, ask them to point to the specific provision in the policy.': 'Si el ajustador dice que algo está excluido, limitado o tiene condiciones, pida que le indique la cláusula exacta de la póliza.',
    'At least one repair estimate of your own, to compare with the insurer’s.': 'Al menos un presupuesto de reparación propio, para compararlo con el de la aseguradora.',
    'Take pictures and keep records of all cleanup and repair costs.': 'Tome fotos y guarde constancia de todos los gastos de limpieza y reparación.',
    'Have your policy number if you can.': 'Tenga a mano su número de póliza, si puede.',
    'Ask where to send your documents.': 'Pregunte adónde enviar sus documentos.',
    'Keep a log of every conversation: the date, the time, the representative’s name, the assigned adjuster, and what was discussed.': 'Lleve un registro de cada conversación: la fecha, la hora, el nombre del representante, el ajustador asignado y lo que se habló.',
    'Ask to see their Flood Control Number card and a government-issued photo ID.': 'Pida ver su tarjeta con el número de control de inundaciones (Flood Control Number) y una identificación oficial con foto.',
    'Keep samples of carpet, flooring, curtains or blinds for the adjuster.': 'Guarde muestras de alfombra, piso, cortinas o persianas para el ajustador.',
    'Photograph and video all damage, including water lines, and the make, model and serial number of appliances and electronics.': 'Tome fotos y video de todos los daños, incluidas las marcas que dejó el agua, y la marca, el modelo y el número de serie de los electrodomésticos y aparatos electrónicos.',
    'Separate damaged from undamaged property.': 'Separe lo dañado de lo que no está dañado.',
    'If they deny the claim, ask for the reason and the specific policy language the decision was based on.': 'Si rechazan el reclamo, pida el motivo y el texto exacto de la póliza en el que se basó la decisión.',
    'Any proof that a fire caused the flow.': 'Cualquier prueba de que un incendio causó el deslizamiento.',
    'Receipts for temporary repairs you made to prevent further damage.': 'Recibos de las reparaciones temporales que hizo para evitar más daños.'
  };
  for (var k in SHEET_ES) C.SHEET_ES[k] = SHEET_ES[k];

  /* Words that only belong to a wildfire, kept off every other pack's general checklist lines. */
  var FIRE = /\b(fire|smoke|soot|ash|stucco)\b/i;
  /* General help only: a line with a number, a time limit, a right, a rule or a coverage statement is left out. */
  var GENERAL_BAN = /\d|\$|%|\b(deadlines?|within|days?|weeks?|months?|years?|law|laws|legal|rights?|required?|must|covers?|covered|coverage|exclu\w*|pays?|reimburs\w*|settle\w*)\b/i;

  /* The call or visit sheet for a pack: the wildfire sheet as it is, or a copy that keeps only general lines and lines
     backed by this pack's sources, with the pack's own lines added. A pack without checked sources keeps only lines
     that pass the general-help check, and shows them as general guidance with no source. */
  function sheet(kind, hz, SOURCES) {
    var def = C.SHEETS[kind];
    if (hz === 'wildfire') return def;
    var general = !CHECKED[hz];
    var add = (SHEET_ADD[hz] || {})[kind] || {};
    return {
      title: def.title, meta: def.meta, log: def.log,
      sections: def.sections.map(function (sec) {
        var s = {}; for (var x in sec) s[x] = sec[x];
        if (!sec.items) return s;
        s.items = sec.items.filter(function (it) {
          if (FIRE.test(it.t)) return false;
          if (it.only && it.only.some(function (o) { return o === 'smoke'; })) return false;
          if (general) return !GENERAL_BAN.test(it.t);
          return it.general || it.src.some(function (d) { return SOURCES[String(d)]; });
        }).map(function (it) {
          if (!general) return it;
          var g = { t: it.t, src: [], general: true }; if (it.only) g.only = it.only; return g;
        }).concat(general ? [] : (add[sec.h] || []));
        return s;
      })
    };
  }

  window.NS_HAZARDS = {
    ORDER: ORDER, LABEL: LABEL, CHECKED: CHECKED, GENERAL_LINE: GENERAL_LINE, OUTSIDE_LINE: OUTSIDE_LINE, NOT_NOTICE: NOT_NOTICE,
    LETTER_WHAT: LETTER_WHAT, STEPS_LEAD: STEPS_LEAD, STEPS: STEPS, sheet: sheet,
    of: function (v) { return ORDER.indexOf(v) !== -1 ? v : 'wildfire'; },
    /* the sources a pack may cite: a source with no hazards list is a wildfire source */
    pack: function (ALL, hz) { var out = {}; Object.keys(ALL).forEach(function (k) { if ((ALL[k].hazards || ['wildfire']).indexOf(hz) !== -1) out[k] = ALL[k]; }); return out; }
  };
})();
