import { MoodId, ShayariCouplet } from '../types';

/**
 * 28 original unattributed Hindi couplets (7 per mood).
 */
export const SHAYARI_COLLECTION: Record<MoodId, ShayariCouplet[]> = {
  [MoodId.GULABI]: [
    {
      id: 'gulabi-1',
      mood: MoodId.GULABI,
      line1: 'खिड़की के बाहर गुलाबी साया ठहर गया है,',
      line2: 'तेरे ख़याल से आज सारा शहर महक गया है।',
    },
    {
      id: 'gulabi-2',
      mood: MoodId.GULABI,
      line1: 'हवा ने आहिस्ता से छू ली हैं तेरी बातें,',
      line2: 'दिल की देहलीज़ पे उतरी हैं गुलाबी रातें।',
    },
    {
      id: 'gulabi-3',
      mood: MoodId.GULABI,
      line1: 'न लफ़्ज़ों की ज़िद है, न कोई शिकवा बाकी है,',
      line2: 'बस एक धुन में सिमटी ये शाम-ए-सफ़र बाकी है।',
    },
    {
      id: 'gulabi-4',
      mood: MoodId.GULABI,
      line1: 'पंखुड़ियाँ गिरती रहीं झील के आईने पर,',
      line2: 'हमने तेरा नाम लिख दिया वक़्त के सफ़ीने पर।',
    },
    {
      id: 'gulabi-5',
      mood: MoodId.GULABI,
      line1: 'चाय की भाप में धुंधला सा चेहरा उभरता है,',
      line2: 'हर गुलाबी लम्हा चुपके से दिल में उतरता है।',
    },
    {
      id: 'gulabi-6',
      mood: MoodId.GULABI,
      line1: 'लकड़ी की चौखट पे ठहरी है हल्की सी रोशनी,',
      line2: 'जैसे किसी अनकही दुआ को मिल गई हो चाँदनी।',
    },
    {
      id: 'gulabi-7',
      mood: MoodId.GULABI,
      line1: 'इस ढलती शाम का रंग तुझसे ही उधार लिया है,',
      line2: 'हमने ख़ामोशी में भी तेरा इंतज़ार किया है।',
    },
  ],
  [MoodId.SUNEHRI]: [
    {
      id: 'sunehri-1',
      mood: MoodId.SUNEHRI,
      line1: 'सुनहरी धूप ने जब पहाड़ों को अलविदा कहा,',
      line2: 'दिल के किसी कोने में एक पुराना गीत जगा।',
    },
    {
      id: 'sunehri-2',
      mood: MoodId.SUNEHRI,
      line1: 'पानी की लहरों पे पिघलता हुआ सोना देखा,',
      line2: 'तेरी हँसी जैसा ही हमने हर कोना देखा।',
    },
    {
      id: 'sunehri-3',
      mood: MoodId.SUNEHRI,
      line1: 'दीपक की लौ में सिमटी हैं पुरानी यादें सारी,',
      line2: 'सुनहरी शाम ने फिर छेड़ी हैं साज़ की तारें प्यारी।',
    },
    {
      id: 'sunehri-4',
      mood: MoodId.SUNEHRI,
      line1: 'बादलों के किनारे जब ज़र्द से होने लगते हैं,',
      line2: 'अनकहे एहसास भी नज़्मों में पिरोने लगते हैं।',
    },
    {
      id: 'sunehri-5',
      mood: MoodId.SUNEHRI,
      line1: 'वक़्त ज़रा थम जाए इस पुल के मोड़ पर आकर,',
      line2: 'हम जी लें एक उम्र तेरी आवाज़ से मिलकर।',
    },
    {
      id: 'sunehri-6',
      mood: MoodId.SUNEHRI,
      line1: 'पीतल के साज़ सी चमकती है ये मद्धम शाम,',
      line2: 'हर साँस में बसता है इक मीठा सा आराम।',
    },
    {
      id: 'sunehri-7',
      mood: MoodId.SUNEHRI,
      line1: 'सूरज की आख़िरी किरण ने कानों में इतना कहा,',
      line2: 'जो दिल के क़रीब रहा, वो दूर होकर भी पास रहा।',
    },
  ],
  [MoodId.SANDHYA]: [
    {
      id: 'sandhya-1',
      mood: MoodId.SANDHYA,
      line1: 'सांध्य बेला में जब परिंदे घर लौट आते हैं,',
      line2: 'तन्हा दिलों के दरीचे भी धीरे से मुस्कुराते हैं।',
    },
    {
      id: 'sandhya-2',
      mood: MoodId.SANDHYA,
      line1: 'सिंदूरी आसमान ने ओढ़ी है मख़मली चादर,',
      line2: 'झिलमिल हुए हैं ख़्वाब दिल के शांत समंदर।',
    },
    {
      id: 'sandhya-3',
      mood: MoodId.SANDHYA,
      line1: 'मेज़ का लैंप जला और साए लम्बे हो गए,',
      line2: 'तेरे संग बिताए पल फिर से ताज़ा हो गए।',
    },
    {
      id: 'sandhya-4',
      mood: MoodId.SANDHYA,
      line1: 'दूर झींगुरों की सरगम रात को बुला रही है,',
      line2: 'मीठी सी ठंडी हवा यादें गुनगुना रही है।',
    },
    {
      id: 'sandhya-5',
      mood: MoodId.SANDHYA,
      line1: 'दिन भर की थकान इस चौखट पर छूट जाती है,',
      line2: 'जब सुरों की नर्म बारिश रूह को छू जाती है।',
    },
    {
      id: 'sandhya-6',
      mood: MoodId.SANDHYA,
      line1: 'सुर्ख़ उफ़क़ के पार इक ख़्वाब अभी बाकी है,',
      line2: 'तेरे नाम से जुड़ी मेरी हर कहानी साक़ी है।',
    },
    {
      id: 'sandhya-7',
      mood: MoodId.SANDHYA,
      line1: 'अँधेरे से पहले की ये मद्धम सी रोशनी,',
      line2: 'लिख देती है दिल पे इक अनदेखी रागिनी।',
    },
  ],
  [MoodId.CHAKRA]: [
    {
      id: 'chakra-1',
      mood: MoodId.CHAKRA,
      line1: 'चाँद ने झील में जब अपना अक्स उतारा,',
      line2: 'रात के सन्नाटे ने धीमे से तुझे पुकारा।',
    },
    {
      id: 'chakra-2',
      mood: MoodId.CHAKRA,
      line1: 'तारों की छत तले वक़्त का पहिया ठहर गया,',
      line2: 'ख़ामोश निगाहों से दिल का पैग़ाम गुज़र गया।',
    },
    {
      id: 'chakra-3',
      mood: MoodId.CHAKRA,
      line1: 'नीले अंबर पे लिख दी है हमने इक दास्तान,',
      line2: 'हर धड़कन में गूँजती है वही पुरानी तान।',
    },
    {
      id: 'chakra-4',
      mood: MoodId.CHAKRA,
      line1: 'बूँदों की रिमझिम और मख़मली रात का पहर,',
      line2: 'तन्हाई भी बन जाती है तेरे साथ हमसफ़र।',
    },
    {
      id: 'chakra-5',
      mood: MoodId.CHAKRA,
      line1: 'शहर सो गया है मगर ये खिड़की अभी जागी है,',
      line2: 'तेरी याद की डोर मेरे हर साज़ से लागी है।',
    },
    {
      id: 'chakra-6',
      mood: MoodId.CHAKRA,
      line1: 'सर्द हवा में भी इक अनजानी सी गर्माहट है,',
      line2: 'दिल के आँगन में अब भी तेरी ही आहट है।',
    },
    {
      id: 'chakra-7',
      mood: MoodId.CHAKRA,
      line1: 'चक्र समय का चलता रहे, ये रात यहीं थम जाए,',
      line2: 'इक नज़्म के बहाने ही सही, तू लबों पे आ जाए।',
    },
  ],
};
