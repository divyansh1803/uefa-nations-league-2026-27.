import { getPersonPortraitUrl } from '../data/portraitRegistry';
import { getNationalTeamColors } from '../data/nationalTeamColors';

/**
 * High-resolution (up to 960px) Wikimedia Commons / Wikipedia portrait URLs
 * sourced directly from Wikimedia imageinfo & Wikipedia pageimages APIs.
 */
export const WIKIMEDIA_PLAYER_PORTRAITS: Record<string, string> = {
  'Kylian Mbappé':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/95/Kylian_Mbappe_France_v_Senegal_16_June_2026-391_%28cropped%29.jpg/960px-Kylian_Mbappe_France_v_Senegal_16_June_2026-391_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Gianluigi Donnarumma':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Norway_Italy_-_June_2025_A_17_%28Gianluigi_Donnarumma%29.jpg/960px-Norway_Italy_-_June_2025_A_17_%28Gianluigi_Donnarumma%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Kevin De Bruyne':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Kevin_De_Bruyne_USMNT_v_Belgium_Mar_28_2026-64_%28cropped%29.jpg/960px-Kevin_De_Bruyne_USMNT_v_Belgium_Mar_28_2026-64_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Hakan Çalhanoğlu':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/AUT_vs._TUR_2016-03-29_%28342%29.jpg/960px-AUT_vs._TUR_2016-03-29_%28342%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Joshua Kimmich':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/Joshua_Kimmich_Ecuador_v_Germany_25_June_2026-149.jpg/960px-Joshua_Kimmich_Ecuador_v_Germany_25_June_2026-149.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Virgil van Dijk':
    'https://upload.wikimedia.org/wikipedia/commons/5/5d/20160604_AUT_NED_8876_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Aleksandar Mitrović':
    'https://upload.wikimedia.org/wikipedia/commons/7/78/Aleksandar_Mitrovi%C4%87_2018_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Tasos Bakasetas':
    'https://upload.wikimedia.org/wikipedia/commons/f/f6/DK-AEK_%284%29_%28croppe.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  Rodri:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Rodri_Argentina_v_Spain_19_July_2026-187_%28cropped%29.jpg/960px-Rodri_Argentina_v_Spain_19_July_2026-187_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Lamine Yamal':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Lamine_Yamal_France_v_Spain_7.24.26-142.jpg/960px-Lamine_Yamal_France_v_Spain_7.24.26-142.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Luka Modrić':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/80/Luka_Modric_Croatia_v_Portugal_2_July_2026-055.jpg/960px-Luka_Modric_Croatia_v_Portugal_2_July_2026-055.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Harry Kane':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/Harry_Kane_England_v_Ghana_23_June_2026-024_%28cropped%29.jpg/960px-Harry_Kane_England_v_Ghana_23_June_2026-024_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Jude Bellingham':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Jude_Bellingham_England_v_Ghana_23_June_2026-061_%28cropped%29.jpg/960px-Jude_Bellingham_England_v_Ghana_23_June_2026-061_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Tomáš Souček':
    'https://upload.wikimedia.org/wikipedia/commons/d/d6/Tom%C3%A1%C5%A1_Sou%C4%8Dek_WHU.jpeg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Cristiano Ronaldo':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Cristiano_Ronaldo_Croatia_v_Portugal_2_July_2026-075_%28cropped%29.jpg/960px-Cristiano_Ronaldo_Croatia_v_Portugal_2_July_2026-075_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Bruno Fernandes':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Bruno_Fernandes_USMNT_v_Portugal_Mar_31_2026-27_%28cropped%29.jpg/960px-Bruno_Fernandes_USMNT_v_Portugal_Mar_31_2026-27_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Pierre-Emile Højbjerg':
    'https://upload.wikimedia.org/wikipedia/commons/9/9e/Pierre-Emile_H%C3%B8jbjerg.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Martin Ødegaard':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Martin_Odegaard_France_v_Norway_26_June_26-014.jpg/960px-Martin_Odegaard_France_v_Norway_26_June_26-014.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Erling Haaland':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Erling_Haaland_Morocco_v_Norway_7_June_2026-51.jpg/960px-Erling_Haaland_Morocco_v_Norway_7_June_2026-51.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Ben Davies':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/58/Ben_Davies_in_Austria_vs._Wales_2016-10-06_%28118%29_02.jpg/960px-Ben_Davies_in_Austria_vs._Wales_2016-10-06_%28118%29_02.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Florian Wirtz':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Florian_Wirtz_Ecuador_v_Germany_25_June_2026-181_%28cropped%29.jpg/960px-Florian_Wirtz_Ecuador_v_Germany_25_June_2026-181_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Jamal Musiala':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Jamal_Musiala_Ecuador_v_Germany_25_June_2026-174_%28cropped%29.jpg/960px-Jamal_Musiala_Ecuador_v_Germany_25_June_2026-174_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Antoine Griezmann':
    'https://upload.wikimedia.org/wikipedia/commons/6/6e/FRA-ARG_%2810%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Mike Maignan':
    'https://upload.wikimedia.org/wikipedia/commons/e/e1/Mike_Maignan_France_v_Norway_26_June_26-132_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Nicolò Barella':
    'https://upload.wikimedia.org/wikipedia/commons/3/33/Nicol%C3%B2_Barella_in_2021_%28cropped_2%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Federico Chiesa':
    'https://upload.wikimedia.org/wikipedia/commons/2/29/Federico_Chiesa_vs_Zenit_2021-10-20_%28cropped2%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Romelu Lukaku':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Romelu_Lukaku_Belgium_v_USA_6_July_2026-038.jpg/960px-Romelu_Lukaku_Belgium_v_USA_6_July_2026-038.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Arda Güler':
    'https://upload.wikimedia.org/wikipedia/commons/c/c7/Arda_G%C3%BCler_2025_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Cody Gakpo':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/Cody_Gakpo_Liverpool_FC_20261103_%281%29_%28cropped%29.JPG/960px-Cody_Gakpo_Liverpool_FC_20261103_%281%29_%28cropped%29.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Dušan Vlahović':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Du%C5%A1an_Vlahovi%C4%87_20261002_%281%29_%28cropped%29.JPG/960px-Du%C5%A1an_Vlahovi%C4%87_20261002_%281%29_%28cropped%29.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Vangelis Pavlidis':
    'https://upload.wikimedia.org/wikipedia/commons/9/9f/VangelisPavlidis.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  Pedri:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Pedri_France_v_Spain_7.24.26-245.jpg/960px-Pedri_France_v_Spain_7.24.26-245.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Joško Gvardiol':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/58/Josko_Gvardiol_Croatia_v_Portugal_2_July_2026-262.jpg/960px-Josko_Gvardiol_Croatia_v_Portugal_2_July_2026-262.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Bukayo Saka':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/Bukayo_Saka_England_v_Ghana_23_June_2026-057_%28cropped%29.jpg/960px-Bukayo_Saka_England_v_Ghana_23_June_2026-057_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Patrik Schick':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/2020-03-10_Fu%C3%9Fball%2C_M%C3%A4nner%2C_UEFA_Champions_League_Achtelfinale%2C_RB_Leipzig_-_Tottenham_Hotspur_1DX_3672_by_Stepro.jpg/960px-2020-03-10_Fu%C3%9Fball%2C_M%C3%A4nner%2C_UEFA_Champions_League_Achtelfinale%2C_RB_Leipzig_-_Tottenham_Hotspur_1DX_3672_by_Stepro.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Nuno Mendes':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Nuno_Mendes_Croatia_v_Portugal_2_July_2026-135_%28cropped%29.jpg/960px-Nuno_Mendes_Croatia_v_Portugal_2_July_2026-135_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Rasmus Højlund':
    'https://upload.wikimedia.org/wikipedia/commons/d/d3/Rasmus_H%C3%B8jlund_with_a_fan.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Brennan Johnson':
    'https://upload.wikimedia.org/wikipedia/commons/d/dc/Brennan_Johnson_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Andrew Robertson':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Andy_Robertson_Scotland_v_Bolivia_6_June_2026-43.jpg/960px-Andy_Robertson_Scotland_v_Bolivia_6_June_2026-43.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Scott McTominay':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Scott_McTominay_Scotland_v_Bolivia_6_June_2026-41.jpg/960px-Scott_McTominay_Scotland_v_Bolivia_6_June_2026-41.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Granit Xhaka':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/Granit_Xhaka_%28cropped%29.jpg/960px-Granit_Xhaka_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Manuel Akanji':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/2023-10-04_Fu%C3%9Fball%2C_M%C3%A4nner%2C_UEFA_Champions_League%2C_RB_Leipzig_-_Manchester_City_FC_1DX_2792_%28Manuel_Akanji%29.jpg/960px-2023-10-04_Fu%C3%9Fball%2C_M%C3%A4nner%2C_UEFA_Champions_League%2C_RB_Leipzig_-_Manchester_City_FC_1DX_2792_%28Manuel_Akanji%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Jan Oblak':
    'https://upload.wikimedia.org/wikipedia/commons/a/a1/Jan_Oblak_2019.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Benjamin Šeško':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/FC_RB_Salzburg_gegen_SK_Austria_Klagenfurt_%282023-05-28%29_38_%28cropped%29.jpg/960px-FC_RB_Salzburg_gegen_SK_Austria_Klagenfurt_%282023-05-28%29_38_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Elif Elmas':
    'https://upload.wikimedia.org/wikipedia/commons/2/2e/Elif_Elmas_2021.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Dominik Szoboszlai':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Dominik_Szoboszlai_04012026_%281%29.jpg/960px-Dominik_Szoboszlai_04012026_%281%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Mykhailo Mudryk':
    'https://upload.wikimedia.org/wikipedia/commons/3/35/%D0%9C%D0%B8%D1%85%D0%B0%D0%B8%D0%BB_%D0%9C%D1%83%D0%B4%D1%80%D0%B8%D0%BA._26_%D0%BC%D0%B0%D1%8F_2021_%D0%B3%D0%BE%D0%B4%D0%B0_%E2%80%94_1233123_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Khvicha Kvaratskhelia':
    'https://upload.wikimedia.org/wikipedia/commons/4/4a/Kvaratskhelia_asse_psg_2425.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Georges Mikautadze':
    'https://upload.wikimedia.org/wikipedia/commons/6/60/Mikautadze_asse_ol_2425.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Manor Solomon':
    'https://upload.wikimedia.org/wikipedia/commons/3/39/Manor_Solomon_-_Press_Conference_-_Israel_Football_Association_-_26_May_2022_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'David Alaba':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/20180610_FIFA_Friendly_Match_Austria_vs._Brazil_David_Alaba_850_1632.jpg/960px-20180610_FIFA_Friendly_Match_Austria_vs._Brazil_David_Alaba_850_1632.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Christoph Baumgartner':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Austria_national_under-21_football_team_-_Teamcamp_October_2019_%2861%29_%28cropped%29.jpg/960px-Austria_national_under-21_football_team_-_Teamcamp_October_2019_%2861%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Evan Ferguson':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Evan_Ferguson_YantsImages_-_Asatur_Yesayants_626_%28cropped%29.jpg/960px-Evan_Ferguson_YantsImages_-_Asatur_Yesayants_626_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Vedat Muriqi':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/Vedat_Muriqi_Fenerbah%C3%A7e_20260717_%286%29.jpg/960px-Vedat_Muriqi_Fenerbah%C3%A7e_20260717_%286%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Robert Lewandowski':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/95/Robert_Lewandowski_NYCFC_v_Chicago_25_July_2026-383.jpg/960px-Robert_Lewandowski_NYCFC_v_Chicago_25_July_2026-383.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Piotr Zieliński':
    'https://upload.wikimedia.org/wikipedia/commons/d/df/Piotr_Zielinski_2018_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Radu Drăgușin':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Radu_Dr%C4%83gu%C8%99in_25072026_%281%29.jpg/960px-Radu_Dr%C4%83gu%C8%99in_25072026_%281%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Viktor Gyökeres':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/Viktor_Gyokeres_France_v_Sweden_6.30.26-123_%28cropped%29.jpg/960px-Viktor_Gyokeres_France_v_Sweden_6.30.26-123_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Alexander Isak':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/32/Alexander_Isak_-_Sweden_-_Greece21_%28cropped%29.jpg/960px-Alexander_Isak_-_Sweden_-_Greece21_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Kristjan Asllani':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f3/Kristjan_Asllani%2C_FC_Salzburg_gegen_Inter_Mailand_%28UEFA_Championsleague_2023-11-08%29_63_%28cropped%29.jpg/960px-Kristjan_Asllani%2C_FC_Salzburg_gegen_Inter_Mailand_%28UEFA_Championsleague_2023-11-08%29_63_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Teemu Pukki':
    'https://upload.wikimedia.org/wikipedia/commons/f/fd/Teemu_Pukki_2022_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Evgeny Yablonsky':
    'https://upload.wikimedia.org/wikipedia/commons/0/0b/Yevgeniy_Yablonskiy.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Nicola Nanni':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/SVK_vs._SMR_2024_San_Marino_Nr._9_Nanni_%282%29.jpg/960px-SVK_vs._SMR_2024_San_Marino_Nr._9_Nanni_%282%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Nicola Krstović':
    'https://upload.wikimedia.org/wikipedia/commons/0/05/Nikola_Krstovi%C4%87_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Henrikh Mkhitaryan':
    'https://upload.wikimedia.org/wikipedia/commons/4/41/Henrikh_Mkhitaryan_2017.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Grigoris Kastanos':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Grigoris_Kastanos_%28crop%29.jpg/960px-Grigoris_Kastanos_%28crop%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Vladislavs Gutkovskis':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/250412_FC_%EC%84%9C%EC%9A%B8_vs_%EB%8C%80%EC%A0%84_%28Vladislavs_Gutkovskis%29.jpg/960px-250412_FC_%EC%84%9C%EC%9A%B8_vs_%EB%8C%80%EC%A0%84_%28Vladislavs_Gutkovskis%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Bakhtiyar Zaynutdinov':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/Bakhtiyor_Zaynutdinov_%28cropped%29.jpg/960px-Bakhtiyor_Zaynutdinov_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Stanislav Lobotka':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Stanislav_Lobotka_2021.jpg/960px-Stanislav_Lobotka_2021.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Viljormur Davidsen':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/FIFA_WC-qualification_2014_-_Austria_vs_Faroe_Islands_2013-03-22_%28127%29.jpg/960px-FIFA_WC-qualification_2014_-_Austria_vs_Faroe_Islands_2013-03-22_%28127%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Ion Nicolaescu':
    'https://upload.wikimedia.org/wikipedia/commons/c/c2/GAE_-_SC_Heerenveen_-_Ion_Nicolaescu.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Hákon Arnar Haraldsson':
    'https://upload.wikimedia.org/wikipedia/commons/1/18/RC_Lens_-_Lille_OSC_%2808-10-2023%29_17_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Ivaylo Chochev':
    'https://upload.wikimedia.org/wikipedia/commons/b/b4/Chochev.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Rauno Sappinen':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Sappinen%2C_Rauno.IMG_2495.JPG/960px-Sappinen%2C_Rauno.IMG_2495.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Danel Sinani':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/2025-04-23_-_FC_St_Pauli_-_Daniel_Sinani.jpg/960px-2025-04-23_-_FC_St_Pauli_-_Daniel_Sinani.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Tjay De Barr':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/Tjay_De_Barr.jpg/960px-Tjay_De_Barr.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Joseph Mbong':
    'https://upload.wikimedia.org/wikipedia/commons/b/b6/Joseph-mbong-malta-2021_%28cropped%29.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Marc Vales':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Andorra_national_football_team_-_Marc_Vales_%28001%29.jpg/960px-Andorra_national_football_team_-_Marc_Vales_%28001%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Gvidas Gineitis':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Lens_-_Torino_FC_%2802-08-2023%29_9_%28cropped%29.jpg/960px-Lens_-_Torino_FC_%2802-08-2023%29_9_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Renat Dadashov':
    'https://upload.wikimedia.org/wikipedia/commons/b/bd/Next_Generation_Trophy_U51-Turnier_des_FC_Red_Bull_Salzburg.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Dennis Salanović':
    'https://upload.wikimedia.org/wikipedia/commons/9/9c/Dennis_Salanovic.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Bernardo Silva':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/Bernardo_Silva_Croatia_v_Portugal_2_July_2026-238.jpg/960px-Bernardo_Silva_Croatia_v_Portugal_2_July_2026-238.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Stefan Savić':
    'https://upload.wikimedia.org/wikipedia/commons/d/d0/Ros-che_25.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Antonijs Černomordijs':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Antonijs_%C4%8Cernomordijs_LVA.jpg/960px-Antonijs_%C4%8Cernomordijs_LVA.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Frenkie de Jong':
    'https://upload.wikimedia.org/wikipedia/commons/4/42/%D0%9C%D0%B0%D1%82%D1%87_%C2%AB%D0%94%D0%B8%D0%BD%D0%B0%D0%BC%D0%BE%C2%BB_-_%C2%AB%D0%91%D0%B0%D1%80%D1%81%D0%B5%D0%BB%D0%BE%D0%BD%D0%B0%C2%BB_0-1._2_%D0%BD%D0%BE%D1%8F%D0%B1%D1%80%D1%8F_2021_%D0%B3%D0%BE%D0%B4%D0%B0._II_%E2%80%94_1289671_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Brian Riemer': '/assets/aistudio/image_ecb35282.png',
  'Berat Gjimshiti':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Berat_Djimsiti_01_%28cropped%29.JPG/960px-Berat_Djimsiti_01_%28cropped%29.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Moisés San Nicolás':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Andorra_national_football_team_-_Moises_San_Nicolas_%28001%29.jpg/960px-Andorra_national_football_team_-_Moises_San_Nicolas_%28001%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Eduard Spertsyan':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Eduard_Spertsyan_YantsImages_-_Asatur_Yesayants_633_%28cropped%29.jpg/960px-Eduard_Spertsyan_YantsImages_-_Asatur_Yesayants_633_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Youri Tielemans':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Youri_Tielemans_USMNT_v_Belgium_Mar_28_2026-20_%28cropped%29.jpg/960px-Youri_Tielemans_USMNT_v_Belgium_Mar_28_2026-20_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Ladislav Krejčí':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Ladislav_Krej%C4%8D%C3%AD_01112025_%281%29.jpg/960px-Ladislav_Krej%C4%8D%C3%AD_01112025_%281%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Graeme Torrilla':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Graeme_Torrilla.jpg/960px-Graeme_Torrilla.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Nuraly Alip':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Nuraly_Alip_Zenit.jpg/960px-Nuraly_Alip_Zenit.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Vladislav Baboglo':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/%D0%92%D0%BB%D0%B0%D0%B4%D0%B8%D1%81%D0%BB%D0%B0%D0%B2_%D0%91%D0%B0%D0%B1%D0%BE%D0%B3%D0%BB%D0%BE_%E2%80%94_%D0%A4%D0%9A_%D0%9A%D0%B0%D1%80%D0%BF%D0%B0%D1%82%D0%B8_%D0%9B%D1%8C%D0%B2%D1%96%D0%B2_%282024%29.jpg/960px-%D0%92%D0%BB%D0%B0%D0%B4%D0%B8%D1%81%D0%BB%D0%B0%D0%B2_%D0%91%D0%B0%D0%B1%D0%BE%D0%B3%D0%BB%D0%BE_%E2%80%94_%D0%A4%D0%9A_%D0%9A%D0%B0%D1%80%D0%BF%D0%B0%D1%82%D0%B8_%D0%9B%D1%8C%D0%B2%D1%96%D0%B2_%282024%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Dušan Tadić':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Dusan_Tadic_EURO2024.png/960px-Dusan_Tadic_EURO2024.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Ramaz Svanadze': '/assets/aistudio/image_44bb00eb.png',
  'Boštjan Cesar': '/assets/aistudio/image_4c0cf65a.png',
  'Jacob Friis': '/assets/aistudio/image_2453739f.png',
  'Atanas Ribarski': '/assets/aistudio/image_9610e630.png',
  'Akis Mantzios': '/assets/aistudio/image_12172309.png',
  'Eyðun Klakstein': '/assets/aistudio/image_18350db4.png',
  'Mindaugas Čepas': '/assets/aistudio/image_8e207e6a.png',
  'Michael Olise':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/Michael_Olise_France_v_Senegal_16_June_2026-307_%28cropped%29.jpg/960px-Michael_Olise_France_v_Senegal_16_June_2026-307_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Pio Esposito':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Francesco_Pio_Esposito_a_La_Spezia_%28cropped%29.jpg/960px-Francesco_Pio_Esposito_a_La_Spezia_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Tijjani Reijnders':
    'https://upload.wikimedia.org/wikipedia/commons/c/c6/Manchester_City_2025_06_26_Juventus_%28cropped_to_Reijniders%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Troy Parrott':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3b/Troy_Parrott_2025.png/960px-Troy_Parrott_2025.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Rei Manaj':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a1/Rey_Manaj.jpg/960px-Rey_Manaj.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Joel Pohjanpalo':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Joel_Pohjanpalo%2C_4_February_2025_-_06.jpg/960px-Joel_Pohjanpalo%2C_4_February_2025_-_06.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Leo Walta':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Leo_Walta_NYCFC_v_LAFC_17_October_2026-155_%28cropped%29.jpg/960px-Leo_Walta_NYCFC_v_LAFC_17_October_2026-155_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Andri Gudjohnsen':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Andri_gudjohnsen_chelsea_gent_2024.jpg/960px-Andri_gudjohnsen_chelsea_gent_2024.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Kerim Alajbegović':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/Jahresbeginnfeier_FC_RB_Salzburg_%282026-01-25_RB_Arena%29_10.jpg/960px-Jahresbeginnfeier_FC_RB_Salzburg_%282026-01-25_RB_Arena%29_10.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Mikkel Damsgaard':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/Mikkel_Damsgaard.jpg/960px-Mikkel_Damsgaard.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Kirill Pechenin':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Kiryl_Pyachenin_2025.jpg/960px-Kiryl_Pyachenin_2025.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Dani Olmo':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/83/Dani_Olmo_France_v_Spain_7.24.26-176_%28cropped%29.jpg/960px-Dani_Olmo_France_v_Spain_7.24.26-176_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Dan Ndoye':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/Lens_-_Nice_%2823-01-2021%29_52.jpg/960px-Lens_-_Nice_%2823-01-2021%29_52.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Orri Óskarsson': '/assets/images/orri_oskarsson_portrait_1795084064723.jpg',
  'Matthew Guillaumier': '/assets/images/matthew_guillaumier_portrait_1795084064947.jpg',
  'Uğurcan Çakır':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/U%C4%9Furcan_%C3%87ak%C4%B1r_-_beIN-Sports-Reklam_%282021%29_%28cropped%29.png/330px-U%C4%9Furcan_%C3%87ak%C4%B1r_-_beIN-Sports-Reklam_%282021%29_%28cropped%29.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Pavel Šulc':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Pavel_%C5%A0ulc_%28cropped%29.jpg/330px-Pavel_%C5%A0ulc_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Jack Hendry':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/36/Jack_Hendry_Scotland_v_Bolivia_6_June_2026-35.jpg/330px-Jack_Hendry_Scotland_v_Bolivia_6_June_2026-35.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Dayot Upamecano':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Dayot_Upamecano_France_v_Senegal_16_June_2026-402_%28cropped%29.jpg/330px-Dayot_Upamecano_France_v_Senegal_16_June_2026-402_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Andrija Živković':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Andrija_%C5%BDivkovi%C4%87_2020.jpg/330px-Andrija_%C5%BDivkovi%C4%87_2020.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Elliot Anderson':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Elliot_Anderson_England_v_Ghana_23_June_2026-059_%28cropped%29.jpg/330px-Elliot_Anderson_England_v_Ghana_23_June_2026-059_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Pedro Neto':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Pedro_Neto_Croatia_v_Portugal_2_July_2026-113.jpg/330px-Pedro_Neto_Croatia_v_Portugal_2_July_2026-113.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Luka Lochoshvili':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/FC_Red_Bull_Salzburg_gegen_Wolfsberger_AC_%282022-02-20%29_26_%28cropped%29.jpg/330px-FC_Red_Bull_Salzburg_gegen_Wolfsberger_AC_%282022-02-20%29_26_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Maksim Samorodov':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Maksim_Samorodov_2025.jpg/330px-Maksim_Samorodov_2025.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Torbjørn Heggem':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Torbjorn_Heggem_France_v_Norway_26_June_26-116.jpg/330px-Torbjorn_Heggem_France_v_Norway_26_June_26-116.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Alessandro Golinucci':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/63/SVK_vs._SMR_2024_San_Marino_Nr._17_GolinucciA_%283%29.jpg/330px-SVK_vs._SMR_2024_San_Marino_Nr._17_GolinucciA_%283%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Stefan Lončar':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Stefan_Lon%C4%8Dar_2025.jpg/330px-Stefan_Lon%C4%8Dar_2025.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'David Møller Wolfe':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/David_Moller_Wolfe_France_v_Norway_26_June_26-017_%28cropped%29.jpg/330px-David_Moller_Wolfe_France_v_Norway_26_June_26-017_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Ivan Perišić':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Ivan_Perisic_Croatia_v_Portugal_2_July_2026-033.jpg/500px-Ivan_Perisic_Croatia_v_Portugal_2_July_2026-033.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Etrit Berisha':
    'https://upload.wikimedia.org/wikipedia/commons/d/d1/Etrit_Berisha.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Miro Tenho':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Miro_Tenho.jpg/500px-Miro_Tenho.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Francisco Conceição':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Francisco_Conceicao_Croatia_v_Portugal_2_July_2026-256.jpg/500px-Francisco_Conceicao_Croatia_v_Portugal_2_July_2026-256.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Kreshnik Hajrizi':
    'https://upload.wikimedia.org/wikipedia/commons/0/0a/Kreshnik_Hajrizi.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Veldin Hodža':
    'https://upload.wikimedia.org/wikipedia/commons/5/5d/FC_Rubin_Kazan_vs._FC_Zenit_Saint_Petersburg_21.11.2026_17_%28cropped%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
  'Sergiy Malyy':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/SerhiyMaliy.png/500px-SerhiyMaliy.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
  'Oleksandr Nazarenko':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/%D0%9C%D0%B0%D1%82%D1%87_%C2%AB%D0%94%D0%B8%D0%BD%D0%B0%D0%BC%D0%BE%C2%BB_%E2%80%93_%C2%AB%D0%9F%D0%BE%D0%BB%D1%96%D1%81%D1%81%D1%8F%C2%BB_3-0._21_%D0%BA%D0%B2%D1%96%D1%82%D0%BD%D1%8F_2024_%D1%80%D0%BE%D0%BA%D1%83_%E2%80%94_1525065.jpg/500px-%D0%9C%D0%B0%D1%82%D1%87_%C2%AB%D0%94%D0%B8%D0%BD%D0%B0%D0%BC%D0%BE%C2%BB_%E2%80%93_%C2%AB%D0%9F%D0%BE%D0%BB%D1%96%D1%81%D1%81%D1%8F%C2%BB_3-0._21_%D0%BA%D0%B2%D1%96%D1%82%D0%BD%D1%8F_2024_%D1%80%D0%BE%D0%BA%D1%83_%E2%80%94_1525065.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
  'Vanja Dragojević': '/assets/images/vanja_dragojevic_portrait_1795335528475.jpg',
  'Karel Mustmaa': '/assets/images/karel_mustmaa_portrait_1795335527789.jpg',
  'Aliaksandr Svirepa': '/assets/images/aliaksandr_svirepa_portrait_1795335527437.jpg',
  'Saied Abu Farchi': '/assets/images/saied_abufarchi_portrait_1795335528550.jpg',
  'Saied / Sayed Abu Farchi': '/assets/images/saied_abufarchi_portrait_1795335528550.jpg',
  'Scott McKenna':
    'https://upload.wikimedia.org/wikipedia/commons/6/69/First_Minister_meets_with_Scottish_National_Football_Team_-_55168603663_%28Scott_McKenna_cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Nikita Stoinov': '/assets/images/nikita_stoinov_portrait_1795335527401.jpg',
  'Christian Rivera': '/assets/images/christian_rivera_portrait_1795335528192.jpg',
  'Jón Dagur Þorsteinsson': '/assets/images/jon_thorsteinsson_portrait_1795335528296.jpg',
  'Armandas Kučys': '/assets/images/armandas_kucys_portrait_1795335528683.jpg',
  'Martin Agnarsson': '/assets/images/martin_agnarsson_portrait_1795335527685.jpg',
  'Kostas Pileas': '/assets/images/kostas_pileas_portrait_1795335527690.jpg',
  'Rúben Dias':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Ruben_Dias_Croatia_v_Portugal_2_July_2026-228_%28cropped%29.jpg/330px-Ruben_Dias_Croatia_v_Portugal_2_July_2026-228_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Karim Benzema':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/Karim_Benzema_vs._FC_Schalke_04_%2816647992937%29.jpg/330px-Karim_Benzema_vs._FC_Schalke_04_%2816647992937%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Gonçalo Guedes':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/Goncalo_Guedes_Croatia_v_Portugal_2_July_2026-004.jpg/330px-Goncalo_Guedes_Croatia_v_Portugal_2_July_2026-004.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Mikel Oyarzabal':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Mikel_Oyarzabal_France_v_Spain_7.24.26-161_%28cropped%29.jpg/330px-Mikel_Oyarzabal_France_v_Spain_7.24.26-161_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Martín Zubimendi':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/Martin_Zubimendi_Argentina_v_Spain_19_July_2026-012.jpg/330px-Martin_Zubimendi_Argentina_v_Spain_19_July_2026-012.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Marcelo Brozović':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Marcelo_Brozovi%C4%87_2021_%28cropped%29.jpg/330px-Marcelo_Brozovi%C4%87_2021_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Sergio Busquets':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Sergio_Busquets_NYCFC_Miami_24_Sep_2025-020_%28cropped%29.jpg/330px-Sergio_Busquets_NYCFC_Miami_24_Sep_2025-020_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  // November 2026 MD5–6 Stand-in & Matchday Captains
  'Denzel Dumfries':
    'https://upload.wikimedia.org/wikipedia/commons/b/b7/Edison_ndreca_inter_egnati_%28cropped_Denzel_Dumfries%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Unai Simón':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Unai_Simon_Argentina_v_Spain_19_July_2026-078_%28cropped%29.jpg/330px-Unai_Simon_Argentina_v_Spain_19_July_2026-078_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Vladimír Coufal':
    'https://upload.wikimedia.org/wikipedia/commons/1/19/Vladim%C3%ADr_Coufal_%28cropped%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
  'João Cancelo':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Joao_Cancelo_Croatia_v_Portugal_2_July_2026-002.jpg/330px-Joao_Cancelo_Croatia_v_Portugal_2_July_2026-002.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Remo Freuler':
    'https://upload.wikimedia.org/wikipedia/commons/c/c6/RemoFreuler.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Trai Hume':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Trai_Hume.05092026_%283%29.jpg/330px-Trai_Hume.05092026_%283%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Otar Kakabadze': '/assets/images/otar_kakabadze_portrait_1795684013073.jpg',
  'Konrad Laimer':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/2022-07-21_Fu%C3%9Fball%2C_M%C3%A4nner%2CFreundschaftsspiel%2C_RB_Leipzig_-_FC_Liverpool_1DX_2137_by_Stepro_%28cropped%29.jpg/330px-2022-07-21_Fu%C3%9Fball%2C_M%C3%A4nner%2CFreundschaftsspiel%2C_RB_Leipzig_-_FC_Liverpool_1DX_2137_by_Stepro_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  "Dara O'Shea":
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Dara_O%27Shea.png/330px-Dara_O%27Shea.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Amar Dedić':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/FC_Salzburg_gegen_Paris_Saint-Germain_UEFA_Champions_League_16.jpg/330px-FC_Salzburg_gegen_Paris_Saint-Germain_UEFA_Champions_League_16.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Răzvan Marin':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Razvan_Marin_%28cropped%29_-_Sweden_vs_Romaina_23_March_2019.jpg/330px-Razvan_Marin_%28cropped%29_-_Sweden_vs_Romaina_23_March_2019.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Max Ebong':
    'https://upload.wikimedia.org/wikipedia/commons/2/2a/Max_Ebong.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled',
  'Nair Tiknizyan':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Nair_Tiknizyan_2021.jpg/330px-Nair_Tiknizyan_2021.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Lukáš Haraslín':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Lukas_Haraslin_2019.jpg/330px-Lukas_Haraslin_2019.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Gunnar Vatnhamar': '/assets/images/gunnar_vatnhamar_portrait_1795684014009.jpg',
  'Ilia Gruev':
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Iliya_Gruev_jr.jpg/330px-Iliya_Gruev_jr.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
  'Justas Lasickas': '/assets/images/justas_lasickas_portrait_1795684013905.jpg',
  'Toral Bayramov':
    'https://upload.wikimedia.org/wikipedia/commons/4/4d/Toral_Bayramov_2022.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled',
};

const NAME_ALIASES: Record<string, string> = {
  'Andy Robertson': 'Andrew Robertson',
  'Nikola Krstović': 'Nicola Krstović',
  'Yevgeniy Yablonskiy': 'Evgeny Yablonsky',
  'Yevgeny Yablonsky': 'Evgeny Yablonsky',
  'Berat Gjimshiti': 'Berat Djimsiti',
  'Anastasios Bakasetas': 'Tasos Bakasetas',
  'Francesco Pio Esposito': 'Pio Esposito',
  'P. Esposito': 'Pio Esposito',
  'Andri Guðjohnsen': 'Andri Gudjohnsen',
  'A. Gudjohnsen': 'Andri Gudjohnsen',
  'Orri Steinn Óskarsson': 'Orri Óskarsson',
  'Sayed Abu Farchi': 'Saied Abu Farchi',
  'Sayed Abu Farkhi': 'Saied Abu Farchi',
  'Saied / Sayed Abu Farchi': 'Saied Abu Farchi',
  'Aleksandr Svirepa': 'Aliaksandr Svirepa',
  'Sergey Maliy': 'Sergiy Malyy',
  'Serhiy Malyi': 'Sergiy Malyy',
  'Ju. Bellingham': 'Jude Bellingham',
  Kane: 'Harry Kane',
  'Gyökeres': 'Viktor Gyökeres',
  Parrott: 'Troy Parrott',
  'Højlund': 'Rasmus Højlund',
  Haaland: 'Erling Haaland',
  Walta: 'Leo Walta',
  Pohjanpalo: 'Joel Pohjanpalo',
  'Ødegaard': 'Martin Ødegaard',
  'Óskarsson': 'Orri Óskarsson',
  Manaj: 'Rei Manaj',
  'Alajbegović': 'Kerim Alajbegović',
  Damsgaard: 'Mikkel Damsgaard',
  Haraldsson: 'Hákon Arnar Haraldsson',
  Pechenin: 'Kirill Pechenin',
  'Kiryl Pyachenin': 'Kirill Pechenin',
  Olmo: 'Dani Olmo',
  Ndoye: 'Dan Ndoye',
  'Maksim Ebong': 'Max Ebong',
  'Dara O’Shea': "Dara O'Shea",
  'Unai Simon': 'Unai Simón',
  'Vladimir Coufal': 'Vladimír Coufal',
  'Joao Cancelo': 'João Cancelo',
  'Amar Dedic': 'Amar Dedić',
  'Razvan Marin': 'Răzvan Marin',
  'Lukas Haraslin': 'Lukáš Haraslín',
  'Ilia Gruev (footballer, born 2000)': 'Ilia Gruev',
};

const resolvedFallbackCache = new Map<string, string | null>();
const inFlightLookups = new Map<string, Promise<string | null>>();

function normalizeName(name: string): string {
  return name.replace(/\s*\(caretaker\)/i, '').trim();
}

export function getPlayerInitials(name: string): string {
  const parts = normalizeName(name).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'UNL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Synchronous high-resolution portrait lookup combining Wikimedia Commons
 * player mappings and the existing verified portrait registry.
 */
export function getPlayerPortraitUrl(name: string): string | undefined {
  if (!name) return undefined;
  const clean = normalizeName(name);
  const alias = NAME_ALIASES[clean] ?? clean;
  const normalizedQuote = clean.replace(/'/g, '’');

  const hiRes =
    WIKIMEDIA_PLAYER_PORTRAITS[name] ??
    WIKIMEDIA_PLAYER_PORTRAITS[clean] ??
    WIKIMEDIA_PLAYER_PORTRAITS[alias] ??
    WIKIMEDIA_PLAYER_PORTRAITS[normalizedQuote];

  if (hiRes) return hiRes;

  const cached = resolvedFallbackCache.get(clean);
  if (cached) return cached;

  return getPersonPortraitUrl(name);
}

export type PortraitSourceKind =
  | 'wikimedia-hires'
  | 'registry'
  | 'live-fallback'
  | 'kit-fallback';

export function getPlayerPortraitSourceKind(name: string): PortraitSourceKind {
  const clean = normalizeName(name);
  const alias = NAME_ALIASES[clean] ?? clean;
  if (
    WIKIMEDIA_PLAYER_PORTRAITS[name] ||
    WIKIMEDIA_PLAYER_PORTRAITS[clean] ||
    WIKIMEDIA_PLAYER_PORTRAITS[alias]
  ) {
    return 'wikimedia-hires';
  }
  if (resolvedFallbackCache.get(clean)) {
    return 'live-fallback';
  }
  if (getPersonPortraitUrl(name)) {
    return 'registry';
  }
  return 'kit-fallback';
}

export interface ResolvePortraitOptions {
  fetchFn?: typeof fetch;
  bypassStatic?: boolean;
}

/**
 * Automated fallback resolver for unmapped or broken portraits:
 * queries Wikipedia REST /page/summary with Wikimedia Commons fallback
 * and caches results to avoid duplicate network requests.
 */
export async function resolvePlayerPortraitWithFallback(
  name: string,
  options: ResolvePortraitOptions = {}
): Promise<string | null> {
  const clean = normalizeName(name);
  if (!clean) return null;

  if (!options.bypassStatic) {
    const syncUrl = getPlayerPortraitUrl(clean);
    if (syncUrl) return syncUrl;
  }

  if (resolvedFallbackCache.has(clean)) {
    return resolvedFallbackCache.get(clean) ?? null;
  }

  const pending = inFlightLookups.get(clean);
  if (pending) return pending;

  const fetchImpl =
    options.fetchFn ?? (typeof fetch === 'function' ? fetch : undefined);
  if (!fetchImpl) {
    resolvedFallbackCache.set(clean, null);
    return null;
  }

  const task = (async () => {
    try {
      const targetTitle = NAME_ALIASES[clean] ?? clean;
      const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        targetTitle.replace(/\s+/g, '_')
      )}`;
      const res = await fetchImpl(summaryUrl);
      if (res.ok) {
        const json = (await res.json()) as {
          originalimage?: { source?: string };
          thumbnail?: { source?: string };
        };
        const found = json.originalimage?.source ?? json.thumbnail?.source ?? null;
        if (found) {
          resolvedFallbackCache.set(clean, found);
          return found;
        }
      }
    } catch {
      // Network unavailable or blocked; gracefully fall through to kit-svg fallback.
    }
    resolvedFallbackCache.set(clean, null);
    return null;
  })().finally(() => {
    inFlightLookups.delete(clean);
  });

  inFlightLookups.set(clean, task);
  return task;
}

/**
 * Builds an inline SVG kit-portrait fallback Data URI themed to the player's
 * national team colours so missing images never produce broken <img> elements.
 */
export function buildKitFallbackDataUri(
  name: string,
  teamId: string,
  badgeText?: string
): string {
  const colors = getNationalTeamColors(teamId);
  const primary =
    colors.kitColors.homePrimary === '#FFFFFF' ? '#1E3A8A' : colors.kitColors.homePrimary;
  const secondary =
    colors.kitColors.homeSecondary === primary ? '#FFFFFF' : colors.kitColors.homeSecondary;
  const initials = getPlayerInitials(name);
  const tag = badgeText ?? initials;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${primary}" />
        <stop offset="100%" stop-color="${colors.tertiary}" />
      </linearGradient>
    </defs>
    <rect width="96" height="96" fill="#0d1530" />
    <path d="M22 32 L36 22 L60 22 L74 32 L68 48 L62 44 L62 88 L34 88 L34 44 L28 48 Z" fill="url(#g)" stroke="${secondary}" stroke-width="3" />
    <text x="48" y="60" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="700" font-family="Arial, sans-serif">${tag}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function clearPlayerPortraitCacheForTests(): void {
  resolvedFallbackCache.clear();
  inFlightLookups.clear();
}
